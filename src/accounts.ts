import { parseStoredAvatar } from "./avatar";
import type { Env, SessionUser } from "./env";
import { createSession, generateRecoveryKey, hashPassword, hashRecoveryKey, sha256Hex, verifyPassword } from "./auth";
import { HttpError } from "./http-error";
import { normalizeRateLimitUsername, type RateLimitAction } from "./rate-limiter-policy";

interface RateLimiterStub {
  evaluate(
    checks: Array<{ policy: string; key: string }>,
    action: RateLimitAction
  ): Promise<{ allowed: boolean; retryAfterSeconds: number }>;
}

export interface Credentials { username: string; password: string }
export interface SignedIn { token: string; user: SessionUser }

const rateLimiter = (env: Env) =>
  env.RATE_LIMITER.get(env.RATE_LIMITER.idFromName("auth")) as unknown as RateLimiterStub;

const tooManyAttempts = (retryAfterSeconds: number) =>
  new HttpError(429, "Too many attempts. Try again later.", { "Retry-After": String(retryAfterSeconds) });

export function validateNewPassword(password: string) {
  if (password.length < 6 || password.length > 128) throw new HttpError(400, "Password must be 6-128 characters.");
}

export function validateNewCredentials({ username, password }: Credentials) {
  if (!/^[A-Za-z0-9_]{2,20}$/.test(username)) throw new HttpError(400, "Username must be 2-20 letters, numbers or underscores.");
  validateNewPassword(password);
}

export async function registerAccount(
  env: Env, credentials: Credentials, ip: string, withRecoveryKey = false
): Promise<SignedIn & { recoveryKey: string | null }> {
  const username = credentials.username.trim();
  validateNewCredentials({ username, password: credentials.password });
  const checks = [{ policy: "register:ip:hour", key: ip }, { policy: "register:ip:day", key: ip }];
  const limit = await rateLimiter(env).evaluate(checks, "check");
  if (!limit.allowed) throw tooManyAttempts(limit.retryAfterSeconds);
  const id = crypto.randomUUID();
  const recoveryKey = withRecoveryKey ? generateRecoveryKey() : null;
  try {
    await env.DB.prepare(`INSERT INTO "users" ("id", "username", "passwordHash", "recoveryKeyHash") VALUES (?1, ?2, ?3, ?4)`)
      .bind(id, username, await hashPassword(credentials.password), recoveryKey && await hashRecoveryKey(recoveryKey)).run();
  } catch {
    await rateLimiter(env).evaluate(checks, "failure");
    throw new HttpError(409, "That username is already taken.");
  }
  await rateLimiter(env).evaluate(checks, "success");
  return {
    token: await createSession(env, id),
    user: { id, username, isAdmin: false, isHoster: false, isDisplay: false, avatar: null },
    recoveryKey
  };
}

export async function loginAccount(env: Env, credentials: Credentials, ip: string): Promise<SignedIn> {
  const username = credentials.username.trim();
  const limitName = normalizeRateLimitUsername(username);
  const userChecks = [{ policy: "login:user", key: limitName }, { policy: "login:pair", key: `${ip}:${limitName}` }];
  const checks = [{ policy: "login:ip", key: ip }, ...userChecks];
  const limit = await rateLimiter(env).evaluate(checks, "check");
  if (!limit.allowed) throw tooManyAttempts(limit.retryAfterSeconds);
  const row = await env.DB.prepare(`SELECT "id", "username", "passwordHash", "isAdmin", "isHoster", "isDisplay", "avatar" FROM "users" WHERE "username" = ?1`)
    .bind(username).first<{ id: string; username: string; passwordHash: string; isAdmin: number; isHoster: number; isDisplay: number; avatar: string | null }>();
  if (!row || !(await verifyPassword(credentials.password, row.passwordHash))) {
    await rateLimiter(env).evaluate(checks, "failure");
    throw new HttpError(401, "Username or password is incorrect.");
  }
  await rateLimiter(env).evaluate(userChecks, "success");
  return {
    token: await createSession(env, row.id),
    user: { id: row.id, username: row.username, isAdmin: row.isAdmin === 1, isHoster: row.isHoster === 1, isDisplay: row.isDisplay === 1, avatar: parseStoredAvatar(row.avatar) }
  };
}

export async function resetAccountPassword(env: Env, username: string, recoveryKey: string, password: string) {
  validateNewPassword(password);
  const invalid = new HttpError(400, "Username or recovery key is invalid.");
  const user = await env.DB.prepare(`SELECT "id", "recoveryKeyHash" FROM "users" WHERE "username" = ?1`)
    .bind(username.trim()).first<{ id: string; recoveryKeyHash: string | null }>();
  if (!user?.recoveryKeyHash) throw invalid;
  const keyHash = await hashRecoveryKey(recoveryKey);
  if (keyHash !== user.recoveryKeyHash) throw invalid;
  const [update] = await env.DB.batch([
    env.DB.prepare(`UPDATE "users" SET "passwordHash" = ?1, "recoveryKeyHash" = NULL WHERE "id" = ?2 AND "recoveryKeyHash" = ?3`)
      .bind(await hashPassword(password), user.id, keyHash),
    env.DB.prepare(`DELETE FROM "sessions" WHERE "userId" = ?1`).bind(user.id)
  ]);
  if (update.meta.changes !== 1) throw invalid;
}

export async function endSession(env: Env, token: string) {
  await env.DB.prepare(`DELETE FROM "sessions" WHERE "tokenHash" = ?1`).bind(await sha256Hex(token)).run();
}

export async function issueRecoveryKey(env: Env, userId: string): Promise<string> {
  const key = generateRecoveryKey();
  const result = await env.DB.prepare(`UPDATE "users" SET "recoveryKeyHash" = ?1 WHERE "id" = ?2`).bind(await hashRecoveryKey(key), userId).run();
  if (result.meta.changes !== 1) throw new HttpError(404, "User not found.");
  return key;
}

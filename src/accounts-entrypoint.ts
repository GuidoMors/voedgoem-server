import { WorkerEntrypoint } from "cloudflare:workers";
import { endSession, issueRecoveryKey, loginAccount, registerAccount, resetAccountPassword, type Credentials } from "./accounts";
import { findSessionUser } from "./auth";
import type { Env } from "./env";
import { HttpError } from "./http-error";
import { sessionCookie } from "./session-cookie";

interface Client { ip: string; origin: string | null }
type Result<T> = ({ ok: true } & T) | { ok: false; status: number; error: string; retryAfter: string | null };

/** isAdmin: an admin of Voedgoem is also the admin of Urchin, who decides there who is a GM. */
const account = (user: { id: string; username: string; isAdmin: boolean }) => ({ id: user.id, username: user.username, isAdmin: user.isAdmin });

// Errors lose their class across a service binding, so expected failures are returned as values.
async function attempt<T extends object>(run: () => Promise<T>): Promise<Result<T>> {
  try {
    return { ok: true, ...await run() };
  } catch (error) {
    if (!(error instanceof HttpError)) throw error;
    return { ok: false, status: error.status, error: error.message, retryAfter: error.headers?.["Retry-After"] ?? null };
  }
}

/**
 * Shared accounts for CommonTime (availability-planner) and Urchin. Reachable only through a service binding
 * from another Worker in the same Cloudflare account, never over public HTTP.
 */
export class Accounts extends WorkerEntrypoint<Env> {
  async login(credentials: Credentials, client: Client) {
    return attempt(async () => {
      const { token, user } = await loginAccount(this.env, credentials, client.ip);
      if (user.isDisplay) {
        await endSession(this.env, token);
        throw new HttpError(403, "Display accounts can only be used on Voedgoem.");
      }
      return { account: account(user), cookie: sessionCookie(token, client.origin) };
    });
  }

  async register(credentials: Credentials, client: Client) {
    return attempt(async () => {
      const { token, user, recoveryKey } = await registerAccount(this.env, credentials, client.ip, true);
      return { account: account(user), recoveryKey: recoveryKey!, cookie: sessionCookie(token, client.origin) };
    });
  }

  async resetPassword(username: string, recoveryKey: string, password: string) {
    return attempt(async () => {
      await resetAccountPassword(this.env, username, recoveryKey, password);
      return {};
    });
  }

  /** The account a session cookie belongs to, or null. */
  async session(token: string) {
    const user = await findSessionUser(this.env, token);
    return user && !user.isDisplay ? account(user) : null;
  }

  async logout(token: string | null, origin: string | null) {
    if (token) await endSession(this.env, token);
    return { cookie: sessionCookie(null, origin) };
  }

  async accountsWithRecoveryKey(): Promise<string[]> {
    const { results } = await this.env.DB.prepare(`SELECT "id" FROM "users" WHERE "recoveryKeyHash" IS NOT NULL`).all<{ id: string }>();
    return results.map(row => row.id);
  }

  /** A recovery key gives access to the account on both sites, so this needs a Voedgoem admin. */
  async createRecoveryKey(adminToken: string, accountId: string) {
    return attempt(async () => {
      if (!(await findSessionUser(this.env, adminToken))?.isAdmin) throw new HttpError(403, "Only Voedgoem admins can create recovery keys.");
      return { recoveryKey: await issueRecoveryKey(this.env, accountId) };
    });
  }
}

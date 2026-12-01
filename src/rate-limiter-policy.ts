export type RateLimitAction = "check" | "failure" | "success";

export interface RateLimitPolicy {
  limit: number;
  windowMs: number;
  blockMs: number;
}

export const RATE_LIMIT_POLICIES: Record<string, RateLimitPolicy> = {
  "login:ip": { limit: 10, windowMs: 10 * 60_000, blockMs: 5 * 60_000 },
  "login:user": { limit: 5, windowMs: 15 * 60_000, blockMs: 15 * 60_000 },
  "login:pair": { limit: 10, windowMs: 15 * 60_000, blockMs: 15 * 60_000 },
  "register:ip:hour": { limit: 3, windowMs: 60 * 60_000, blockMs: 60 * 60_000 },
  "register:ip:day": { limit: 10, windowMs: 24 * 60 * 60_000, blockMs: 24 * 60 * 60_000 }
};

export interface RateLimitRow {
  failures: number;
  windowStart: number;
  blockedUntil: number;
}

export interface RateLimitDecision {
  allowed: boolean;
  retryAfterSeconds: number;
  failures: number;
  windowStart: number;
  blockedUntil: number;
}

export function normalizeRateLimitUsername(username: string) {
  return username.trim().toLocaleLowerCase("en-US");
}

export function normalizeRateLimitIp(request: Request) {
  return request.headers.get("CF-Connecting-IP")?.trim() || "unknown";
}

export function evaluateRateLimit(
  policyName: string,
  row: RateLimitRow | null,
  action: RateLimitAction,
  now: number
): RateLimitDecision {
  const policy = RATE_LIMIT_POLICIES[policyName];
  if (!policy) throw new Error(`Unknown rate-limit policy ${policyName}`);

  if (action === "success") {
    return {
      allowed: true,
      retryAfterSeconds: 0,
      failures: 0,
      windowStart: now,
      blockedUntil: 0
    };
  }

  let failures = row?.failures ?? 0;
  let windowStart = row?.windowStart ?? now;
  let blockedUntil = row?.blockedUntil ?? 0;

  if (blockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((blockedUntil - now) / 1000),
      failures,
      windowStart,
      blockedUntil
    };
  }

  if (windowStart + policy.windowMs <= now) {
    failures = 0;
    windowStart = now;
    blockedUntil = 0;
  }

  if (action === "check") {
    return {
      allowed: true,
      retryAfterSeconds: 0,
      failures,
      windowStart,
      blockedUntil
    };
  }

  failures++;
  if (failures >= policy.limit) blockedUntil = now + policy.blockMs;

  return {
    allowed: blockedUntil === 0,
    retryAfterSeconds: blockedUntil ? Math.ceil((blockedUntil - now) / 1000) : 0,
    failures,
    windowStart,
    blockedUntil
  };
}

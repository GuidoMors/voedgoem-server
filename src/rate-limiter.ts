import { DurableObject } from "cloudflare:workers";
import type { Env } from "./env";
import {
  evaluateRateLimit,
  type RateLimitAction,
  type RateLimitRow
} from "./rate-limiter-policy";

interface RateLimitCheck {
  policy: string;
  key: string;
}

export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

export class RateLimiter extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.blockConcurrencyWhile(async () => {
      this.ctx.storage.sql.exec(`
        CREATE TABLE IF NOT EXISTS rateLimits (
          policy TEXT NOT NULL,
          key TEXT NOT NULL,
          failures INTEGER NOT NULL DEFAULT 0,
          windowStart INTEGER NOT NULL,
          blockedUntil INTEGER NOT NULL DEFAULT 0,
          PRIMARY KEY (policy, key)
        )
      `);
    });
  }

  async evaluate(
    checks: RateLimitCheck[],
    action: RateLimitAction = "check"
  ): Promise<RateLimitResult> {
    const now = Date.now();
    let longestRetry = 0;

    for (const check of checks) {
      const cursor = this.ctx.storage.sql.exec(
        `SELECT failures, windowStart, blockedUntil FROM rateLimits WHERE policy = ?1 AND key = ?2`,
        check.policy,
        check.key
      );
      const stored = cursor.toArray()[0] as {
        failures: number;
        windowStart: number;
        blockedUntil: number;
      } | undefined;
      const row: RateLimitRow | null = stored ? {
        failures: stored.failures,
        windowStart: stored.windowStart,
        blockedUntil: stored.blockedUntil
      } : null;

      const decision = evaluateRateLimit(check.policy, row, action, now);
      longestRetry = Math.max(longestRetry, decision.retryAfterSeconds);

      if (action === "success") {
        this.ctx.storage.sql.exec(
          `DELETE FROM rateLimits WHERE policy = ?1 AND key = ?2`,
          check.policy,
          check.key
        );
      } else if (action === "failure") {
        this.ctx.storage.sql.exec(
          `INSERT INTO rateLimits (policy, key, failures, windowStart, blockedUntil)
           VALUES (?1, ?2, ?3, ?4, ?5)
           ON CONFLICT(policy, key) DO UPDATE SET
             failures = excluded.failures,
             windowStart = excluded.windowStart,
             blockedUntil = excluded.blockedUntil`,
          check.policy,
          check.key,
          decision.failures,
          decision.windowStart,
          decision.blockedUntil
        );
      }
    }

    return {
      allowed: longestRetry === 0,
      retryAfterSeconds: longestRetry
    };
  }
}

import assert from "node:assert/strict";
import { test } from "node:test";
import {
  evaluateRateLimit,
  normalizeRateLimitIp,
  normalizeRateLimitUsername
} from "./rate-limiter-policy";

test("username normalization is stable for limiter keys", () => {
  assert.equal(normalizeRateLimitUsername("  Guido  "), "guido");
  assert.equal(normalizeRateLimitUsername("GUIDO"), "guido");
});

test("Cloudflare connecting IP is preferred", () => {
  const request = new Request("https://example.test", {
    headers: { "CF-Connecting-IP": " 203.0.113.10 " }
  });
  assert.equal(normalizeRateLimitIp(request), "203.0.113.10");
  assert.equal(normalizeRateLimitIp(new Request("https://example.test")), "unknown");
});

test("login IP policy blocks after ten failures", () => {
  const now = 1_000;
  let row = null;
  for (let attempt = 1; attempt <= 10; attempt++) {
    const result = evaluateRateLimit("login:ip", row, "failure", now);
    row = {
      failures: result.failures,
      windowStart: result.windowStart,
      blockedUntil: result.blockedUntil
    };
  }
  assert.equal(row!.blockedUntil, now + 5 * 60_000);
  assert.equal(
    evaluateRateLimit("login:ip", row, "check", now + 1_000).allowed,
    false
  );
});

test("window expiry resets failure count", () => {
  const now = 1_000;
  const first = evaluateRateLimit("login:user", null, "failure", now);
  const reset = evaluateRateLimit("login:user", {
    failures: first.failures,
    windowStart: first.windowStart,
    blockedUntil: 0
  }, "check", now + 16 * 60_000);
  assert.equal(reset.failures, 0);
  assert.equal(reset.allowed, true);
});

test("successful login action clears limiter counters", () => {
  const result = evaluateRateLimit("login:user", {
    failures: 4,
    windowStart: 1_000,
    blockedUntil: 0
  }, "success", 2_000);
  assert.equal(result.allowed, true);
  assert.equal(result.failures, 0);
  assert.equal(result.blockedUntil, 0);
});

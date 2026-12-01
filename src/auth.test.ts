import assert from "node:assert/strict";
import { test } from "node:test";
import { hashPassword, readToken, verifyPassword } from "./auth";

test("password hashing verifies the original password and rejects another", async () => {
  const stored = await hashPassword("correct horse");
  assert.equal(await verifyPassword("correct horse", stored), true);
  assert.equal(await verifyPassword("incorrect horse", stored), false);
  assert.equal(await verifyPassword("correct horse", "invalid"), false);
});

test("Authorization bearer token takes priority over query token", () => {
  const request = new Request("https://example.test/api/test?token=query-token", {
    headers: { Authorization: "Bearer header-token" }
  });
  assert.equal(readToken(request, new URL(request.url)), "header-token");
});

test("query token remains supported when Authorization is absent", () => {
  const request = new Request("https://example.test/api/test?token=query-token");
  assert.equal(readToken(request, new URL(request.url)), "query-token");
  assert.equal(readToken(request, new URL("https://example.test/api/test")), null);
});

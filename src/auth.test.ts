import assert from "node:assert/strict";
import { test } from "node:test";
import { hashPassword, readToken, verifyPassword } from "./auth";
import { sessionCookie } from "./session-cookie";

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
  assert.deepEqual(readToken(request, new URL(request.url)), { token: "header-token", fromCookie: false });
});

test("query token remains supported when Authorization is absent", () => {
  const request = new Request("https://example.test/api/test?token=query-token");
  assert.deepEqual(readToken(request, new URL(request.url)), { token: "query-token", fromCookie: false });
  assert.equal(readToken(request, new URL("https://example.test/api/test")), null);
});

test("the session cookie is used only when no explicit token is sent", () => {
  const url = "https://example.test/api/test";
  const cookie = "other=1; voedgoem_session=cookie-token";
  assert.deepEqual(readToken(new Request(url, { headers: { Cookie: cookie } }), new URL(url)), { token: "cookie-token", fromCookie: true });
  assert.deepEqual(readToken(new Request(url, { headers: { Cookie: cookie, Authorization: "Bearer header-token" } }), new URL(url)), { token: "header-token", fromCookie: false });
  assert.equal(readToken(new Request(url, { headers: { Cookie: "voedgoem_session=" } }), new URL(url)), null);
});

test("the session cookie is shared by the live sites only", () => {
  for (const origin of ["https://voedgoem.app", "https://commontime.voedgoem.app"]) {
    assert.match(sessionCookie("t", origin), /^voedgoem_session=t; .*HttpOnly; SameSite=Lax; Domain=voedgoem\.app; Secure$/);
  }
  assert.doesNotMatch(sessionCookie("t", "https://evilvoedgoem.app"), /Domain/);
  assert.doesNotMatch(sessionCookie("t", "http://localhost:5173"), /Domain|Secure/);
  assert.match(sessionCookie("t", null), /Secure$/);
  assert.match(sessionCookie(null, "https://voedgoem.app"), /^voedgoem_session=; .*Max-Age=0/);
});

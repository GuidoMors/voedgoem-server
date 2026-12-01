# Authentication login and registration rate limiting

Status: planned for a later implementation pass.

## Goal

Protect public login and registration endpoints without permanently locking out users or treating all shared networks as a single abusive source.

Use a dedicated Cloudflare Durable Object as the application-level rate limiter. Use Cloudflare request-rate limits or Turnstile as outer protection against broad automation and distributed abuse.

## Policies

Apply separate limits to registration and login.

| Policy | Suggested limit | Suggested block |
|---|---:|---:|
| Login attempts per IP | 10 in 10 minutes | 5 minutes |
| Failed attempts per username | 5 in 15 minutes | 15 minutes |
| Failed attempts per username | 10 in 1 hour | 1 hour |
| Failed IP + username attempts | 10 in 15 minutes | 15 minutes |
| Registrations per IP | 3 in 1 hour | 1 hour |
| Registrations per IP | 10 in 24 hours | 24 hours |

These values are starting defaults, not final requirements. Tune them after observing legitimate traffic and abuse.

## Counter keys

Use normalized, separate keys for each protection scope:

```text
login:ip:<IP>
login:user:<normalizedUsername>
login:ip-user:<IP>:<normalizedUsername>
register:ip:<IP>
```

Use the Durable Object instance for the key or partition by key name inside a dedicated limiter object. Durable Object execution serializes writes for each instance, making counters accurate under concurrent requests.

## Durable Object behavior

Implement a `RateLimiter` Durable Object that accepts a kind, key, and attempt outcome.

It should:

1. Read the current counter and block state.
2. Atomically increment the attempt counter.
3. Record failed login attempts only.
4. Return whether the attempt is allowed and the remaining retry delay.
5. Persist block state through Durable Object storage when needed.
6. Return `429` when a policy is exceeded.

The interface can follow this shape:

```ts
type RateLimitResult = {
  allowed: boolean;
  retryAfterSeconds: number;
};

checkAttempt(kind: "login" | "registration", key: string): Promise<RateLimitResult>;
recordFailure(kind: "login" | "registration", key: string): Promise<RateLimitResult>;
```

## Login request flow

1. Extract the source IP from the Cloudflare request context.
2. Normalize the username consistently with the authentication code.
3. Check the IP login limiter.
4. Check the username login limiter.
5. Check the IP + username login limiter.
6. Validate the credentials.
7. Report a failure to the applicable login counters.
8. Reset username and IP + username failure counters after a successful login.

A successful login should not necessarily reset the IP-wide login counter, preventing a single successful attempt from clearing broad IP abuse.

Malformed requests or validation failures are HTTP `400` responses and should not count as password guesses.

## Registration request flow

1. Extract the source IP from the Cloudflare request context.
2. Check registration IP limits before account creation.
3. Validate the registration payload.
4. Create the account or return a normal registration error.
5. Return `429` plus `Retry-After` when a registration policy is exceeded.

Registration should be protected separately because attackers rotate usernames.

## IP handling

Use Cloudflare's request context rather than trusting arbitrary forwarded headers.

Use the platform-provided source IP and account for Cloudflare proxy behavior. Keep limits for shared NAT networks temporary and somewhat generous.

Avoid permanent IP-based account restrictions.

## Responses

Return consistent login failures so account existence remains ambiguous.

```http
HTTP/1.1 429 Too Many Requests
Retry-After: 900
Content-Type: application/json
```

```json
{
  "error": "Too many attempts. Try again later."
}
```

Password or username validation failures can remain distinct in the application, but should not reveal whether a username exists.

## Cloudflare controls

Use Cloudflare as an outer layer:

- Request-rate rules on `/api/auth/login`
- Request-rate rules on `/api/auth/register`
- Turnstile or a managed challenge after repeated failures
- Platform-level firewall or bot rules for clearly abusive traffic
- Separate rules for shared infrastructure and known trusted sources

Cloudflare controls should challenge or block broad bursts. Application-level limiting should provide account-aware blocking.

## Registration controls

Additional protections to consider if IP limiting is insufficient:

- Invitation-only registration
- Turnstile for initial or elevated registration bursts
- A minimum interval between registrations from one source
- Username reservation and retry protections
- Disposable-account cleanup
- Monitoring for large registration bursts

## Observability

Record:

- policy key type
- rejection reason
- blocked and unblocked events
- attempt outcome
- block duration
- retry delay
- source country/network

Prefer logging a hashed or normalized username instead of plaintext. Never log passwords or bearer/session tokens.

## Metrics

Track:

- login attempts
- login failures
- successful logins
- registration attempts
- registration successes
- `429` responses
- block count by policy
- false-positive reports or unusually high block rates

## Implementation phases

1. Add IP-only login limiting.
2. Add username and IP + username login limiting.
3. Add registration IP limiting.
4. Add consistent `429` and `Retry-After` responses.
5. Add basic metrics and operational visibility.
6. Add Turnstile or Managed Challenge if measured abuse requires it.
7. Add Cloudflare request-rate rules and bot protections.

Start with short windows and temporary blocks. Tighten limits only after traffic and false-positive behavior are measurable.

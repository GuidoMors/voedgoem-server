// One login cookie for voedgoem.app and its subdomains (CommonTime uses the same accounts).
const SESSION_COOKIE = "voedgoem_session";
const SHARED_DOMAIN = "voedgoem.app";
export const SESSION_DAYS = 30;

/**
 * Builds the Set-Cookie value; a null token clears the cookie. On the live sites the cookie covers
 * every voedgoem.app subdomain, elsewhere (local development) only the host that set it.
 */
export function sessionCookie(token: string | null, origin: string | null): string {
  let url: URL | null = null;
  try { url = origin ? new URL(origin) : null; } catch { /* treat as unknown */ }
  const shared = url !== null && (url.hostname === SHARED_DOMAIN || url.hostname.endsWith(`.${SHARED_DOMAIN}`));
  return [
    `${SESSION_COOKIE}=${token ?? ""}`,
    "Path=/",
    `Max-Age=${token ? SESSION_DAYS * 86_400 : 0}`,
    "HttpOnly",
    "SameSite=Lax",
    ...(shared ? [`Domain=${SHARED_DOMAIN}`] : []),
    ...(url?.protocol === "http:" ? [] : ["Secure"])
  ].join("; ");
}

export function readSessionCookie(request: Request): string | null {
  for (const part of (request.headers.get("Cookie") ?? "").split(";")) {
    const [name, value] = part.trim().split("=", 2);
    if (name === SESSION_COOKIE && value) return value;
  }
  return null;
}

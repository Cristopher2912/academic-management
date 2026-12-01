/**
 * In-memory request limiting – Owner: Kevin Tenorio (MON-02, OWASP A07).
 * Fixed windows permit N attempts per key in X milliseconds.
 * Limits apply per server instance; multiple production instances require shared storage such as Redis.
 */
type RateLimitEntry = { count: number; resetsAt: number };
const entries = new Map<string, RateLimitEntry>();

export function applyRateLimit(key: string, maximum: number, windowMs: number) {
  const now = Date.now();
  const current = entries.get(key);

  if (!current || current.resetsAt <= now) {
    entries.set(key, { count: 1, resetsAt: now + windowMs });
    return { allowed: true, remaining: maximum - 1, retryAfter: 0 };
  }
  current.count += 1;
  const allowed = current.count <= maximum;
  return {
    allowed,
    remaining: Math.max(0, maximum - current.count),
    retryAfter: allowed ? 0 : Math.ceil((current.resetsAt - now) / 1000),
  };
}

export const rateLimit = applyRateLimit;

/** Check whether a key is blocked without adding an attempt, so only failed logins count. */
export function checkRateLimit(key: string, maximum: number) {
  const now = Date.now();
  const current = entries.get(key);
  if (!current || current.resetsAt <= now) return { blocked: false, retryAfter: 0 };
  return { blocked: current.count >= maximum, retryAfter: Math.ceil((current.resetsAt - now) / 1000) };
}

/** Get the client IP from proxy/CDN headers. */
export function ipFromHeaders(headers: Headers) {
  return headers.get("x-forwarded-for")?.split(",")[0]?.trim() || headers.get("x-real-ip") || "local";
}
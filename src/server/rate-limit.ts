/**
 * In-memory request limiting — Kevin Tenorio (MON-02, OWASP A07).
 * Fixed windows permit N attempts per key in X milliseconds.
 * Limits apply per server instance; multiple production instances require shared storage such as Redis.
 */
type RateLimitEntry = { count: number; resetsAt: number };
const entries = new Map<string, RateLimitEntry>();

export function applyRateLimit(key: string, maximum: number, ventanaMs: number) {
  const now = Date.now();
  const current = entries.get(key);

  if (!current || current.resetsAt <= now) {
    entries.set(key, { count: 1, resetsAt: now + ventanaMs });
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

/** Check whether a key is blocked without adding an attempt, so only failed logins count. */
export function checkRateLimit(key: string, maximum: number) {
  const now = Date.now();
  const current = entries.get(key);
  if (!current || current.resetsAt <= now) return { blocked: false, retryAfter: 0 };
  return { blocked: current.count >= maximum, retryAfter: Math.ceil((current.resetsAt - now) / 1000) };
}

/** Get the client IP from proxy/CDN headers. */
export function ipFromHeaders(h: Headers) {
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

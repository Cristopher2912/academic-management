/**
 * Webhook HMAC-SHA256 signatures — Sarith Chamorro.
 * Shared by /api/webhooks/email, the simulator, and tests.
 */
import crypto from "node:crypto";

/** Provider signature: HMAC-SHA256(secret, `${timestamp}.${body}`), encoded as hexadecimal. */
export function signPayload(body: string, timestamp: string, secret: string) {
  return crypto.createHmac("sha256", secret).update(`${timestamp}.${body}`).digest("hex");
}

/** Constant-time comparison with timingSafeEqual prevents information leaks through response timing. */
export function isSignatureValid(body: string, timestamp: string, signature: string, secret: string) {
  if (!/^[0-9a-f]{64}$/i.test(signature)) return false;
  const a = Buffer.from(signature, "hex");
  const b = Buffer.from(signPayload(body, timestamp, secret), "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

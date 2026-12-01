/**
 * HMAC-SHA256 webhook signature – Owner: Sarith Chamorro
 * Used by the receiver (/api/webhooks/email), the simulation script and the tests.
 */
import crypto from "node:crypto";

/** Signature computed by the provider: HMAC-SHA256(secret, `${timestamp}.${body}`) in hexadecimal. */
export function firmar(cuerpo: string, timestamp: string, secreto: string) {
  return crypto.createHmac("sha256", secreto).update(`${timestamp}.${cuerpo}`).digest("hex");
}

/** Constant-time comparison (timingSafeEqual) so response timing leaks no information. */
export function firmaValida(cuerpo: string, timestamp: string, firma: string, secreto: string) {
  if (!/^[0-9a-f]{64}$/i.test(firma)) return false;
  const a = Buffer.from(firma, "hex");
  const b = Buffer.from(firmar(cuerpo, timestamp, secreto), "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

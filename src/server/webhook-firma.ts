/**
 * Firma HMAC-SHA256 de webhooks – Responsable: Sarith Chamorro
 * La usan el receptor (/api/webhooks/email), el script de simulación y las pruebas.
 */
import crypto from "node:crypto";

/** Firma que calcula el proveedor: HMAC-SHA256(secreto, `${timestamp}.${cuerpo}`) en hexadecimal. */
export function firmar(cuerpo: string, timestamp: string, secreto: string) {
  return crypto.createHmac("sha256", secreto).update(`${timestamp}.${cuerpo}`).digest("hex");
}

/** Compara en tiempo constante (timingSafeEqual) para no filtrar información por el tiempo de respuesta. */
export function firmaValida(cuerpo: string, timestamp: string, firma: string, secreto: string) {
  if (!/^[0-9a-f]{64}$/i.test(firma)) return false;
  const a = Buffer.from(firma, "hex");
  const b = Buffer.from(firmar(cuerpo, timestamp, secreto), "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/**
 * Notification delivery – Owner: Sarith Chamorro (RF-07)
 *
 * Flow when a teacher publishes a grade:
 * 1. The Notificacion is saved in PostgreSQL (estadoEntrega = PENDIENTE).
 * 2. The WebSocket server is notified and pushes it instantly to the student's browser.
 * 3. It is handed to the email/SMS provider. The provider later confirms via WEBHOOK
 *    (/api/webhooks/email), which changes the status to ENTREGADA or FALLIDA.
 *
 * If the WebSocket server does not respond, the grade is still saved: the notification
 * stays in the DB and the student sees it on reload (graceful degradation, OWASP A10).
 */
import { db } from "@/lib/db";

export type EventoNotificacion = {
  id: string;
  titulo: string;
  mensaje: string;
  createdAt: string;
};

export async function notificarUsuario(usuarioId: string, titulo: string, mensaje: string) {
  const notificacion = await db.notificacion.create({ data: { usuarioId, titulo, mensaje } });

  const evento: EventoNotificacion = {
    id: notificacion.id,
    titulo,
    mensaje,
    createdAt: notificacion.createdAt.toISOString(),
  };

  await Promise.allSettled([publicarEnWebSocket(usuarioId, evento), enviarAlProveedor(notificacion.id)]);
  return notificacion;
}

/** Calls the ws-server internal endpoint with a shared secret and a 2 s timeout. */
async function publicarEnWebSocket(usuarioId: string, evento: EventoNotificacion) {
  const url = process.env.WS_INTERNAL_URL;
  const secreto = process.env.WS_INTERNAL_SECRET;
  if (!url || !secreto) return;
  try {
    await fetch(`${url}/publicar`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-internal-secret": secreto },
      body: JSON.stringify({ usuarioId, evento }),
      signal: AbortSignal.timeout(2000),
    });
  } catch (error) {
    console.warn("[notify] ws-server unavailable:", (error as Error).message);
  }
}

/**
 * Hands the notification to the email/SMS provider. In this project the provider is simulated:
 * the confirmation arrives with `npm run webhook:simular`, which signs and sends the event
 * just like a real provider would (Twilio, SendGrid, etc.).
 */
async function enviarAlProveedor(notificacionId: string) {
  console.info(`[notify] notification ${notificacionId} sent to the email provider (simulated)`);
}

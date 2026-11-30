/**
 * Envío de notificaciones – Responsable: Sarith Chamorro (RF-07)
 *
 * Flujo cuando un docente publica una nota:
 * 1. Se guarda la Notificacion en PostgreSQL (estadoEntrega = PENDIENTE).
 * 2. Se avisa al servidor WebSocket, que la envía al instante al navegador del estudiante.
 * 3. Se entrega al proveedor de correo/SMS. El proveedor confirma después por WEBHOOK
 *    (/api/webhooks/email), que cambia el estado a ENTREGADA o FALLIDA.
 *
 * Si el servidor WebSocket no responde, la nota se guarda igual: la notificación
 * queda en la BD y el estudiante la ve al recargar (degradación controlada, OWASP A10).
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

/** Llama al endpoint interno del ws-server con un secreto compartido y un tiempo límite de 2 s. */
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
    console.warn("[notificar] ws-server no disponible:", (error as Error).message);
  }
}

/**
 * Entrega al proveedor de correo/SMS. En este proyecto el proveedor se simula:
 * la confirmación llega con `npm run webhook:simular`, que firma y envía el evento
 * igual que lo haría un proveedor real (Twilio, SendGrid, etc.).
 */
async function enviarAlProveedor(notificacionId: string) {
  console.info(`[notificar] notificación ${notificacionId} enviada al proveedor de correo (simulado)`);
}

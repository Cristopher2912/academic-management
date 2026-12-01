/**
 * Notification delivery — Sarith Chamorro (RF-07).
 * Grade publication persists a PENDING notification, pushes it through WebSocket,
 * and hands it to the email/SMS provider. The /api/webhooks/email callback records DELIVERED or FAILED.
 * A WebSocket outage does not prevent grade persistence; notifications remain available after reload (OWASP A10).
 */
import { db } from "@/lib/db";

export type NotificationEvent = {
  id: string;
  title: string;
  message: string;
  createdAt: string;
};

export async function notifyUser(userId: string, title: string, message: string) {
  const notification = await db.notification.create({ data: { userId, title, message } });

  const event: NotificationEvent = {
    id: notification.id,
    title,
    message,
    createdAt: notification.createdAt.toISOString(),
  };

  await Promise.allSettled([publishToWebSocket(userId, event), sendToProvider(notification.id)]);
  return notification;
}

/** Call the internal WebSocket endpoint using a shared secret and a two second timeout. */
async function publishToWebSocket(userId: string, event: NotificationEvent) {
  const url = process.env.WS_INTERNAL_URL;
  const secret = process.env.WS_INTERNAL_SECRET;
  if (!url || !secret) return;
  try {
    await fetch(`${url}/publish`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-internal-secret": secret },
      body: JSON.stringify({ userId, event }),
      signal: AbortSignal.timeout(2000),
    });
  } catch (error) {
    console.warn("[notify] ws-server unavailable:", (error as Error).message);
  }
}

/**
 * Hand off to the email/SMS provider, simulated in this project:
 * confirmation comes from `npm run webhook:simulate`, which signs and sends the event
 * as a real provider such as Twilio or SendGrid would.
 */
async function sendToProvider(notificationId: string) {
  console.info(`[notify] notification ${notificationId} sent to the email provider (simulated)`);
}

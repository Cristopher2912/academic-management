/**
 * Email/SMS provider simulator – Owner: Sarith Chamorro
 * Usage: npm run webhook:simular            (uses the latest PENDIENTE notification)
 *        npm run webhook:simular -- <id>    (a specific notification)
 *
 * Sends 3 requests to /api/webhooks/email to demonstrate the validations:
 * 1. Valid, signed event           → 200 and the notification becomes ENTREGADA
 * 2. The SAME event again          → 200 with duplicado: true (idempotency)
 * 3. Event with a fake signature   → 401
 */
import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { firmar } from "../src/server/webhook-firma";

try {
  process.loadEnvFile();
} catch {
  /* no .env */
}

const URL_APP = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const SECRETO = process.env.WEBHOOK_SECRET;

async function enviar(descripcion: string, cuerpo: string, firma: string, timestamp: string) {
  const r = await fetch(`${URL_APP}/api/webhooks/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-signature": firma, "x-timestamp": timestamp },
    body: cuerpo,
  });
  console.log(`${descripcion} → HTTP ${r.status}`, await r.text());
}

async function main() {
  if (!SECRETO) throw new Error("WEBHOOK_SECRET is missing in .env");
  const prisma = new PrismaClient();
  const id =
    process.argv[2] ??
    (await prisma.notificacion.findFirst({ where: { estadoEntrega: "PENDIENTE" }, orderBy: { createdAt: "desc" } }))?.id;
  await prisma.$disconnect();
  if (!id) throw new Error("There are no PENDIENTE notifications. Publish a grade first.");

  const cuerpo = JSON.stringify({
    id: `evt_${crypto.randomUUID()}`,
    type: "message.delivered",
    data: { notificacionId: id },
  });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const firma = firmar(cuerpo, timestamp, SECRETO);

  console.log(`Notification: ${id}\n`);
  await enviar("1. Valid event", cuerpo, firma, timestamp);
  await enviar("2. Same event (duplicate)", cuerpo, firma, timestamp);
  await enviar("3. Fake signature", cuerpo, "0".repeat(64), timestamp);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});

/**
 * Simulador del proveedor de correo/SMS – Responsable: Sarith Chamorro
 * Uso: npm run webhook:simular            (usa la última notificación PENDIENTE)
 *      npm run webhook:simular -- <id>    (una notificación concreta)
 *
 * Envía 3 peticiones a /api/webhooks/email para demostrar las validaciones:
 * 1. Evento válido y firmado       → 200 y la notificación pasa a ENTREGADA
 * 2. El MISMO evento otra vez      → 200 con duplicado: true (idempotencia)
 * 3. Evento con firma falsa        → 401
 */
import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { firmar } from "../src/server/webhook-firma";

try {
  process.loadEnvFile();
} catch {
  /* sin .env */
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
  if (!SECRETO) throw new Error("Falta WEBHOOK_SECRET en .env");
  const prisma = new PrismaClient();
  const id =
    process.argv[2] ??
    (await prisma.notificacion.findFirst({ where: { estadoEntrega: "PENDIENTE" }, orderBy: { createdAt: "desc" } }))?.id;
  await prisma.$disconnect();
  if (!id) throw new Error("No hay notificaciones PENDIENTES. Publica una nota primero.");

  const cuerpo = JSON.stringify({
    id: `evt_${crypto.randomUUID()}`,
    type: "message.delivered",
    data: { notificacionId: id },
  });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const firma = firmar(cuerpo, timestamp, SECRETO);

  console.log(`Notificación: ${id}\n`);
  await enviar("1. Evento válido", cuerpo, firma, timestamp);
  await enviar("2. Mismo evento (duplicado)", cuerpo, firma, timestamp);
  await enviar("3. Firma falsa", cuerpo, "0".repeat(64), timestamp);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});

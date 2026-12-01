/**
 * Email/SMS provider simulator — Sarith Chamorro.
 * Usage: npm run webhook:simulate [-- <notificationId>]
 * Uses the latest PENDING notification when no ID is given.
 * Demonstrates a valid signed delivery (200), duplicate delivery (200, duplicate: true),
 * and an invalid signature (401) against /api/webhooks/email.
 */
import crypto from "node:crypto";
import { PrismaClient } from "@prisma/client";
import { signPayload } from "../src/server/webhook-signature";

try {
  process.loadEnvFile();
} catch {
  /* without .env */
}

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const SECRET = process.env.WEBHOOK_SECRET;

async function send(description: string, body: string, signature: string, timestamp: string) {
  const r = await fetch(`${APP_URL}/api/webhooks/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-signature": signature, "x-timestamp": timestamp },
    body: body,
  });
  console.log(`${description} → HTTP ${r.status}`, await r.text());
}

async function main() {
  if (!SECRET) throw new Error("WEBHOOK_SECRET is missing from .env");
  const prisma = new PrismaClient();
  const id =
    process.argv[2] ??
    (await prisma.notification.findFirst({ where: { deliveryStatus: "PENDING" }, orderBy: { createdAt: "desc" } }))?.id;
  await prisma.$disconnect();
  if (!id) throw new Error("No PENDING notifications. Publish a grade first.");

  const body = JSON.stringify({
    id: `evt_${crypto.randomUUID()}`,
    type: "message.delivered",
    data: { notificationId: id },
  });
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = signPayload(body, timestamp, SECRET);

  console.log(`Notification: ${id}\n`);
  await send("1. Valid event", body, signature, timestamp);
  await send("2. Mismo event (duplicate)", body, signature, timestamp);
  await send("3. Invalid signature", body, "0".repeat(64), timestamp);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});

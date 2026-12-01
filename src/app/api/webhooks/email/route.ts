/**
 * Email/SMS provider webhook receiver — Sarith Chamorro.
 * POST /api/webhooks/email reads the raw body and validates its HMAC-SHA256 signature
 * with constant-time comparison. Rejects timestamps older than five minutes to prevent replay.
 * Persists event IDs and delivery updates atomically; duplicate events return 200 without reapplying changes.
 * Responds promptly with 2xx; failures allow provider retries.
 */
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { isSignatureValid } from "@/server/webhook-signature";

const TOLERANCE_SECONDS = 5 * 60;

const eventSchema = z.object({
  id: z.string().min(1).max(100),
  type: z.enum(["message.delivered", "message.failed"]),
  data: z.object({ notificationId: z.string().min(1).max(40) }),
});

export async function POST(req: Request) {
  const secret = process.env.WEBHOOK_SECRET;
  if (!secret) return Response.json({ error: "Webhook is not configured." }, { status: 503 });

  const body = await req.text();
  const signature = req.headers.get("x-signature") ?? "";
  const timestamp = req.headers.get("x-timestamp") ?? "";

  // Steps 2 and 3: signature and age.
  const age = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!timestamp || Number.isNaN(age) || age > TOLERANCE_SECONDS) {
    return Response.json({ error: "Event expired or missing a timestamp." }, { status: 401 });
  }
  if (!isSignatureValid(body, timestamp, signature, secret)) {
    return Response.json({ error: "Invalid signature." }, { status: 401 });
  }

  let event: z.infer<typeof eventSchema>;
  try {
    event = eventSchema.parse(JSON.parse(body));
  } catch {
    return Response.json({ error: "Invalid event format." }, { status: 400 });
  }

  try {
    // Step 4: persist the event ID and apply the update in one transaction.
    await db.$transaction([
      db.webhookEvent.create({ data: { id: event.id, type: event.type } }),
      db.notification.updateMany({
        where: { id: event.data.notificationId },
        data: { deliveryStatus: event.type === "message.delivered" ? "DELIVERED" : "FAILED" },
      }),
    ]);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return Response.json({ received: true, duplicate: true }); // already processed: ignore
    }
    console.error("[webhook] processing error", error);
    return Response.json({ error: "Internal error." }, { status: 500 }); // the provider will retry
  }

  return Response.json({ received: true });
}

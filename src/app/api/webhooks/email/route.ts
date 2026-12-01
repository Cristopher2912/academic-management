/**
 * Webhook receiver for the email/SMS provider – Owner: Sarith Chamorro
 * POST /api/webhooks/email
 *
 * The provider reports whether a notification was delivered or failed. Security steps:
 * 1. The RAW body is read (the signature is computed over the exact bytes).
 * 2. The HMAC-SHA256 signature of `${timestamp}.${body}` is verified with the shared secret,
 *    comparing with timingSafeEqual (prevents timing attacks).
 * 3. Events older than 5 minutes are rejected (prevents replays).
 * 4. Idempotency: if the event id was already processed, it answers 200 without repeating the action.
 * 5. It answers quickly with 2xx; otherwise the provider retries.
 */
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { firmaValida } from "@/server/webhook-firma";

const TOLERANCIA_SEGUNDOS = 5 * 60;

const eventoSchema = z.object({
  id: z.string().min(1).max(100),
  type: z.enum(["message.delivered", "message.failed"]),
  data: z.object({ notificacionId: z.string().min(1).max(40) }),
});

export async function POST(req: Request) {
  const secreto = process.env.WEBHOOK_SECRET;
  if (!secreto) return Response.json({ error: "Webhook not configured." }, { status: 503 });

  const cuerpo = await req.text();
  const firma = req.headers.get("x-signature") ?? "";
  const timestamp = req.headers.get("x-timestamp") ?? "";

  // Steps 2 and 3: signature and age.
  const edad = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!timestamp || Number.isNaN(edad) || edad > TOLERANCIA_SEGUNDOS) {
    return Response.json({ error: "Event expired or missing its timestamp." }, { status: 401 });
  }
  if (!firmaValida(cuerpo, timestamp, firma, secreto)) {
    return Response.json({ error: "Invalid signature." }, { status: 401 });
  }

  let evento: z.infer<typeof eventoSchema>;
  try {
    evento = eventoSchema.parse(JSON.parse(cuerpo));
  } catch {
    return Response.json({ error: "Event with an invalid format." }, { status: 400 });
  }

  try {
    // Step 4: store the event id and apply the change in a single transaction.
    await db.$transaction([
      db.webhookEvento.create({ data: { id: evento.id, tipo: evento.type } }),
      db.notificacion.updateMany({
        where: { id: evento.data.notificacionId },
        data: { estadoEntrega: evento.type === "message.delivered" ? "ENTREGADA" : "FALLIDA" },
      }),
    ]);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return Response.json({ recibido: true, duplicado: true }); // already processed: ignored
    }
    console.error("[webhook] processing error", error);
    return Response.json({ error: "Internal error." }, { status: 500 }); // the provider will retry
  }

  return Response.json({ recibido: true });
}

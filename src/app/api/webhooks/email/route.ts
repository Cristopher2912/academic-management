/**
 * Receptor de webhook del proveedor de correo/SMS – Responsable: Sarith Chamorro
 * POST /api/webhooks/email
 *
 * El proveedor avisa si una notificación se entregó o falló. Pasos de seguridad:
 * 1. Se lee el cuerpo CRUDO (la firma se calcula sobre los bytes exactos).
 * 2. Se verifica la firma HMAC-SHA256 de `${timestamp}.${cuerpo}` con el secreto compartido,
 *    comparando con timingSafeEqual (evita ataques de tiempo).
 * 3. Se rechazan eventos con más de 5 minutos (evita reenvíos o "replay").
 * 4. Idempotencia: si el id del evento ya se procesó, se responde 200 sin repetir la acción.
 * 5. Se responde rápido con 2xx; si no, el proveedor reintenta.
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
  if (!secreto) return Response.json({ error: "Webhook no configurado." }, { status: 503 });

  const cuerpo = await req.text();
  const firma = req.headers.get("x-signature") ?? "";
  const timestamp = req.headers.get("x-timestamp") ?? "";

  // Paso 2 y 3: firma y antigüedad.
  const edad = Math.abs(Date.now() / 1000 - Number(timestamp));
  if (!timestamp || Number.isNaN(edad) || edad > TOLERANCIA_SEGUNDOS) {
    return Response.json({ error: "Evento expirado o sin marca de tiempo." }, { status: 401 });
  }
  if (!firmaValida(cuerpo, timestamp, firma, secreto)) {
    return Response.json({ error: "Firma inválida." }, { status: 401 });
  }

  let evento: z.infer<typeof eventoSchema>;
  try {
    evento = eventoSchema.parse(JSON.parse(cuerpo));
  } catch {
    return Response.json({ error: "Evento con formato inválido." }, { status: 400 });
  }

  try {
    // Paso 4: registrar el id del evento y aplicar el cambio en una misma transacción.
    await db.$transaction([
      db.webhookEvento.create({ data: { id: evento.id, tipo: evento.type } }),
      db.notificacion.updateMany({
        where: { id: evento.data.notificacionId },
        data: { estadoEntrega: evento.type === "message.delivered" ? "ENTREGADA" : "FALLIDA" },
      }),
    ]);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      return Response.json({ recibido: true, duplicado: true }); // ya procesado: se ignora
    }
    console.error("[webhook] error al procesar", error);
    return Response.json({ error: "Error interno." }, { status: 500 }); // el proveedor reintentará
  }

  return Response.json({ recibido: true });
}

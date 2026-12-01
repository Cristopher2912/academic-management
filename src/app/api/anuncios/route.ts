/**
 * API REST de anuncios – Responsable: Sarith Chamorro
 * GET  /api/anuncios   lista pública
 * POST /api/anuncios   publicar (solo ADMIN). Regenera la página ISR /anuncios al instante.
 */
import { revalidatePath, revalidateTag } from "next/cache";
import { db } from "@/lib/db";
import { conManejoDeErrores } from "@/lib/errors";
import { anuncioCrearSchema } from "@/lib/validation/anuncios";
import { requireRole } from "@/server/authz";
import { verificarOrigen } from "@/server/security";
import { json, leerJson, opciones } from "@/server/http";

export const GET = conManejoDeErrores(async () => {
  const datos = await db.anuncio.findMany({ orderBy: { publicadoEn: "desc" }, take: 20 });
  // Datos públicos: se pueden cachear 60 s.
  return Response.json({ datos }, { headers: { "Cache-Control": "public, max-age=60" } });
});

export const POST = conManejoDeErrores(async (req: Request) => {
  verificarOrigen(req);
  await requireRole("ADMIN");
  const datos = anuncioCrearSchema.parse(await leerJson(req));
  const anuncio = await db.anuncio.create({ data: datos });

  // ISR bajo demanda: invalida la página /anuncios para que la próxima visita la regenere.
  revalidateTag("anuncios", "max");
  revalidatePath("/anuncios");
  return json(req, anuncio, 201);
});

export const OPTIONS = opciones;

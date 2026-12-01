/**
 * Announcements REST API – Owner: Sarith Chamorro
 * GET  /api/anuncios   public list
 * POST /api/anuncios   publish (ADMIN only). Regenerates the ISR page /anuncios instantly.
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
  // Public data: can be cached for 60 s.
  return Response.json({ datos }, { headers: { "Cache-Control": "public, max-age=60" } });
});

export const POST = conManejoDeErrores(async (req: Request) => {
  verificarOrigen(req);
  await requireRole("ADMIN");
  const datos = anuncioCrearSchema.parse(await leerJson(req));
  const anuncio = await db.anuncio.create({ data: datos });

  // On-demand ISR: invalidates the /anuncios page so the next visit regenerates it.
  revalidateTag("anuncios", "max");
  revalidatePath("/anuncios");
  return json(req, anuncio, 201);
});

export const OPTIONS = opciones;

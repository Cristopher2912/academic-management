/**
 * GET /api/public/materias  – PUBLIC read-only API for the Jamstack module.
 * No session, no cookies and no personal data (catalog only).
 */
import { db } from "@/lib/db";
import { conManejoDeErrores } from "@/lib/errors";
import { cabecerasCorsPublicas } from "@/server/security";

export const GET = conManejoDeErrores(async () => {
  const materias = await db.materia.findMany({
    select: {
      codigo: true,
      nombre: true,
      creditos: true,
      semestre: true,
      carrera: { select: { nombre: true, slug: true } },
      docente: { select: { nombre: true } },
    },
    orderBy: { codigo: "asc" },
  });
  return Response.json(
    { datos: materias, generadoEn: new Date().toISOString() },
    { headers: { ...cabecerasCorsPublicas, "Cache-Control": "public, max-age=300" } },
  );
});

export function OPTIONS() {
  return new Response(null, { status: 204, headers: cabecerasCorsPublicas });
}

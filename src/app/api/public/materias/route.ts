/**
 * GET /api/public/materias  – API PÚBLICA de solo lectura para el módulo Jamstack.
 * No requiere sesión, no usa cookies y no devuelve datos personales (solo catálogo).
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

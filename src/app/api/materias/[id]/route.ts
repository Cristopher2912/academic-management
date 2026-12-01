/**
 * GET    /api/materias/:id   detalle (ADMIN, su docente o un estudiante matriculado)
 * PATCH  /api/materias/:id   editar (solo ADMIN)
 * DELETE /api/materias/:id   eliminar (solo ADMIN)
 */
import { db } from "@/lib/db";
import { conManejoDeErrores, errores } from "@/lib/errors";
import { idSchema } from "@/lib/validation/comunes";
import { materiaActualizarSchema } from "@/lib/validation/materias";
import { requireRole, requireUser } from "@/server/authz";
import { verificarOrigen } from "@/server/security";
import { json, leerJson, opciones } from "@/server/http";
import { incluirMateria, validarDocente } from "@/server/services/materias";

type Ctx = { params: Promise<{ id: string }> };

export const GET = conManejoDeErrores(async (req: Request, { params }: Ctx) => {
  const usuario = await requireUser();
  const id = idSchema.parse((await params).id);
  const materia = await db.materia.findUnique({ where: { id }, include: incluirMateria });
  if (!materia) throw errores.noEncontrado("Materia");

  if (usuario.rol === "DOCENTE" && materia.docenteId !== usuario.id) throw errores.prohibido();
  if (usuario.rol === "ESTUDIANTE") {
    const matriculado = await db.matricula.findFirst({ where: { materiaId: id, estudianteId: usuario.id } });
    if (!matriculado) throw errores.prohibido();
  }
  return json(req, materia);
});

export const PATCH = conManejoDeErrores(async (req: Request, { params }: Ctx) => {
  verificarOrigen(req);
  await requireRole("ADMIN");
  const id = idSchema.parse((await params).id);
  const cambios = materiaActualizarSchema.parse(await leerJson(req));
  if (cambios.docenteId) await validarDocente(cambios.docenteId);
  const materia = await db.materia.update({ where: { id }, data: cambios, include: incluirMateria });
  return json(req, materia);
});

export const DELETE = conManejoDeErrores(async (req: Request, { params }: Ctx) => {
  verificarOrigen(req);
  await requireRole("ADMIN");
  const id = idSchema.parse((await params).id);
  await db.materia.delete({ where: { id } });
  return new Response(null, { status: 204 });
});

export const OPTIONS = opciones;

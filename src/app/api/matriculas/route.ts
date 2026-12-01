/**
 * Enrollments REST API – Owner: Sarith Chamorro
 * GET  /api/matriculas?materiaId=&estudianteId=&periodo=&q=&page=  list filtered by role
 * POST /api/matriculas                                             enroll (ADMIN only)
 */
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { conManejoDeErrores, HttpError } from "@/lib/errors";
import { parametros } from "@/lib/validation/comunes";
import { matriculaCrearSchema, matriculaListadoSchema } from "@/lib/validation/matriculas";
import { requireRole, requireUser } from "@/server/authz";
import { verificarOrigen } from "@/server/security";
import { json, leerJson, metaPaginacion, opciones, paginar } from "@/server/http";

const incluir = {
  estudiante: { select: { id: true, nombre: true, email: true } },
  materia: { select: { id: true, codigo: true, nombre: true } },
} satisfies Prisma.MatriculaInclude;

export const GET = conManejoDeErrores(async (req: Request) => {
  const usuario = await requireUser();
  const { q, materiaId, estudianteId, periodo, page, pageSize } = matriculaListadoSchema.parse(parametros(req.url));

  const where: Prisma.MatriculaWhereInput = {
    ...(materiaId && { materiaId }),
    ...(estudianteId && { estudianteId }),
    ...(periodo && { periodo }),
    // Role restriction (A01): ALWAYS applied, even if the client sends other filters.
    ...(usuario.rol === "ESTUDIANTE" && { estudianteId: usuario.id }),
    ...(usuario.rol === "DOCENTE" && { materia: { docenteId: usuario.id } }),
    ...(q && { estudiante: { nombre: { contains: q, mode: "insensitive" } } }),
  };

  const [total, datos] = await Promise.all([
    db.matricula.count({ where }),
    db.matricula.findMany({
      where,
      include: incluir,
      orderBy: [{ materia: { codigo: "asc" } }, { estudiante: { nombre: "asc" } }],
      ...paginar(page, pageSize),
    }),
  ]);
  return json(req, { datos, meta: metaPaginacion(total, page, pageSize) });
});

export const POST = conManejoDeErrores(async (req: Request) => {
  verificarOrigen(req);
  await requireRole("ADMIN");
  const datos = matriculaCrearSchema.parse(await leerJson(req));
  const estudiante = await db.user.findUnique({ where: { id: datos.estudianteId }, select: { rol: true } });
  if (estudiante?.rol !== "ESTUDIANTE") throw new HttpError(400, "Only students can be enrolled.");
  // If the same enrollment already exists, Prisma throws P2002 → 409 Conflict.
  const matricula = await db.matricula.create({ data: datos, include: incluir });
  return json(req, matricula, 201);
});

export const OPTIONS = opciones;

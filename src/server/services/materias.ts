// Utilidades compartidas de materias.
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/errors";

export const incluirMateria = {
  docente: { select: { id: true, nombre: true } },
  carrera: { select: { id: true, nombre: true } },
  _count: { select: { matriculas: true } },
} satisfies Prisma.MateriaInclude;

/** El docente asignado debe existir y tener rol DOCENTE. */
export async function validarDocente(docenteId: string) {
  const docente = await db.user.findUnique({ where: { id: docenteId }, select: { rol: true } });
  if (docente?.rol !== "DOCENTE") throw new HttpError(400, "El docente asignado no es válido.");
}

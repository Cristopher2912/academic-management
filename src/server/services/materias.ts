// Shared course utilities.
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/errors";

export const incluirMateria = {
  docente: { select: { id: true, nombre: true } },
  carrera: { select: { id: true, nombre: true } },
  _count: { select: { matriculas: true } },
} satisfies Prisma.MateriaInclude;

/** The assigned teacher must exist and have the DOCENTE role. */
export async function validarDocente(docenteId: string) {
  const docente = await db.user.findUnique({ where: { id: docenteId }, select: { rol: true } });
  if (docente?.rol !== "DOCENTE") throw new HttpError(400, "The assigned teacher is not valid.");
}

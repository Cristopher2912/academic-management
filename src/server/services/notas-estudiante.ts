// Notas de un estudiante con la MISMA forma que devuelve GET /api/notas (para prefetch + hidratación).
import { db } from "@/lib/db";
import { incluirNota, notaAJson } from "@/server/services/notas";

export async function notasDeEstudiante(estudianteId: string, periodo: string) {
  const notas = await db.nota.findMany({
    where: { matricula: { estudianteId, periodo } },
    include: incluirNota,
    orderBy: [{ matricula: { materia: { codigo: "asc" } } }, { tipo: "asc" }],
  });
  return { datos: notas.map(notaAJson) };
}

export const clavesNotasEstudiante = (estudianteId: string, periodo: string) => ["notas", "estudiante", estudianteId, periodo] as const;

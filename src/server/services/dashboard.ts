/**
 * Indicadores del dashboard (RF-06) – Cristopher Alquinga
 * Se calculan en el servidor según el rol: cada usuario ve solo el alcance que le corresponde.
 */
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import type { UsuarioSesion } from "@/server/authz";

export async function indicadores(usuario: UsuarioSesion) {
  const alcance: Prisma.MatriculaWhereInput =
    usuario.rol === "ESTUDIANTE"
      ? { estudianteId: usuario.id }
      : usuario.rol === "DOCENTE"
        ? { materia: { docenteId: usuario.id } }
        : {};

  const matriculas = await db.matricula.findMany({
    where: alcance,
    select: {
      estudianteId: true,
      materia: { select: { codigo: true, nombre: true } },
      notas: { select: { valor: true } },
      asistencias: { select: { estado: true } },
    },
  });

  const promedio = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const todasLasNotas = matriculas.flatMap((m) => m.notas.map((n) => Number(n.valor)));
  const asistencias = matriculas.flatMap((m) => m.asistencias);
  const presentes = asistencias.filter((a) => a.estado !== "AUSENTE").length;

  // Promedio por materia para el gráfico de barras.
  const porMateria = new Map<string, { nombre: string; notas: number[] }>();
  for (const m of matriculas) {
    const actual = porMateria.get(m.materia.codigo) ?? { nombre: m.materia.nombre, notas: [] };
    actual.notas.push(...m.notas.map((n) => Number(n.valor)));
    porMateria.set(m.materia.codigo, actual);
  }

  return {
    promedioGeneral: promedio(todasLasNotas),
    asistencia: asistencias.length ? Math.round((presentes / asistencias.length) * 100) : 0,
    estudiantes: new Set(matriculas.map((m) => m.estudianteId)).size,
    materias: porMateria.size,
    notasRegistradas: todasLasNotas.length,
    porMateria: [...porMateria.entries()]
      .map(([codigo, v]) => ({ codigo, nombre: v.nombre, promedio: promedio(v.notas) }))
      .sort((a, b) => a.codigo.localeCompare(b.codigo)),
  };
}

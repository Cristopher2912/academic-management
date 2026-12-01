/**
 * Grade business logic – Owner: Sarith Chamorro
 * Used by the REST API, GraphQL and SOAP, so the rules are the same in all three.
 */
import type { Prisma, TipoNota } from "@prisma/client";
import { db } from "@/lib/db";
import { errores } from "@/lib/errors";
import { notificarUsuario } from "@/server/notificar";
import { requireDocenteDeMateria, type UsuarioSesion } from "@/server/authz";

const NOMBRE_TIPO: Record<TipoNota, string> = { PARCIAL1: "Partial 1", PARCIAL2: "Partial 2", FINAL: "Final" };

export const incluirNota = {
  matricula: {
    select: {
      periodo: true,
      estudiante: { select: { id: true, nombre: true } },
      materia: { select: { id: true, codigo: true, nombre: true } },
    },
  },
} satisfies Prisma.NotaInclude;

type NotaConRelaciones = Prisma.NotaGetPayload<{ include: typeof incluirNota }>;

/** Prisma returns Decimal; it is converted to a number for JSON. */
export function notaAJson(n: NotaConRelaciones) {
  return {
    id: n.id,
    tipo: n.tipo,
    valor: Number(n.valor),
    periodo: n.matricula.periodo,
    estudiante: n.matricula.estudiante,
    materia: n.matricula.materia,
    actualizadaEn: n.updatedAt.toISOString(),
  };
}

/** Role-based filter: students only see their grades and teachers only those of their courses (A01). */
export function filtroNotasPorRol(usuario: UsuarioSesion): Prisma.NotaWhereInput {
  if (usuario.rol === "ESTUDIANTE") return { matricula: { estudianteId: usuario.id } };
  if (usuario.rol === "DOCENTE") return { matricula: { materia: { docenteId: usuario.id } } };
  return {};
}

/**
 * Records or updates a grade (upsert by enrollment + type).
 * Only the course teacher. Saves an audit record and notifies the student.
 */
export async function registrarNota(datos: { matriculaId: string; tipo: TipoNota; valor: number }) {
  const matricula = await db.matricula.findUnique({
    where: { id: datos.matriculaId },
    select: { id: true, estudianteId: true, materiaId: true, materia: { select: { nombre: true } } },
  });
  if (!matricula) throw errores.prohibido(); // does not reveal whether the enrollment exists
  const docente = await requireDocenteDeMateria(matricula.materiaId);

  const anterior = await db.nota.findUnique({
    where: { matriculaId_tipo: { matriculaId: datos.matriculaId, tipo: datos.tipo } },
    select: { valor: true },
  });

  // Transaction: the grade and its audit record are saved together or not at all.
  const nota = await db.$transaction(async (tx) => {
    const guardada = await tx.nota.upsert({
      where: { matriculaId_tipo: { matriculaId: datos.matriculaId, tipo: datos.tipo } },
      create: { matriculaId: datos.matriculaId, tipo: datos.tipo, valor: datos.valor, registradaPorId: docente.id },
      update: { valor: datos.valor, registradaPorId: docente.id },
      include: incluirNota,
    });
    await tx.auditoriaNota.create({
      data: {
        notaId: guardada.id,
        usuarioId: docente.id,
        valorAnterior: anterior?.valor ?? null,
        valorNuevo: datos.valor,
        accion: anterior ? "ACTUALIZAR" : "CREAR",
      },
    });
    return guardada;
  });

  await notificarUsuario(
    matricula.estudianteId,
    "Grade published",
    `Your ${NOMBRE_TIPO[datos.tipo]} grade in ${matricula.materia.nombre} was published: ${datos.valor.toFixed(2)}.`,
  );

  return notaAJson(nota);
}

/** Finds a grade and checks that the logged-in teacher can modify it. */
export async function obtenerNotaEditable(id: string) {
  const nota = await db.nota.findUnique({ where: { id }, include: { matricula: { select: { materiaId: true } } } });
  if (!nota) throw errores.noEncontrado("Nota");
  const docente = await requireDocenteDeMateria(nota.matricula.materiaId);
  return { nota, docente };
}

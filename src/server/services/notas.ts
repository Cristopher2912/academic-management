/**
 * Lógica de negocio de notas – Responsable: Sarith Chamorro
 * La usan la API REST, GraphQL y SOAP: así las reglas son las mismas en los tres.
 */
import type { Prisma, TipoNota } from "@prisma/client";
import { db } from "@/lib/db";
import { errores } from "@/lib/errors";
import { notificarUsuario } from "@/server/notificar";
import { requireDocenteDeMateria, type UsuarioSesion } from "@/server/authz";

const NOMBRE_TIPO: Record<TipoNota, string> = { PARCIAL1: "Parcial 1", PARCIAL2: "Parcial 2", FINAL: "Final" };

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

/** Prisma devuelve Decimal; para JSON se convierte a número. */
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

/** Filtro según el rol: el estudiante solo ve sus notas y el docente solo las de sus materias (A01). */
export function filtroNotasPorRol(usuario: UsuarioSesion): Prisma.NotaWhereInput {
  if (usuario.rol === "ESTUDIANTE") return { matricula: { estudianteId: usuario.id } };
  if (usuario.rol === "DOCENTE") return { matricula: { materia: { docenteId: usuario.id } } };
  return {};
}

/**
 * Registra o actualiza una nota (upsert por matrícula + tipo).
 * Solo el docente de la materia. Guarda auditoría y notifica al estudiante.
 */
export async function registrarNota(datos: { matriculaId: string; tipo: TipoNota; valor: number }) {
  const matricula = await db.matricula.findUnique({
    where: { id: datos.matriculaId },
    select: { id: true, estudianteId: true, materiaId: true, materia: { select: { nombre: true } } },
  });
  if (!matricula) throw errores.prohibido(); // no se revela si la matrícula existe
  const docente = await requireDocenteDeMateria(matricula.materiaId);

  const anterior = await db.nota.findUnique({
    where: { matriculaId_tipo: { matriculaId: datos.matriculaId, tipo: datos.tipo } },
    select: { valor: true },
  });

  // Transacción: la nota y su auditoría se guardan juntas o no se guarda ninguna.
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
    "Nota publicada",
    `Se publicó tu nota de ${NOMBRE_TIPO[datos.tipo]} en ${matricula.materia.nombre}: ${datos.valor.toFixed(2)}.`,
  );

  return notaAJson(nota);
}

/** Busca una nota y verifica que el docente de la sesión pueda modificarla. */
export async function obtenerNotaEditable(id: string) {
  const nota = await db.nota.findUnique({ where: { id }, include: { matricula: { select: { materiaId: true } } } });
  if (!nota) throw errores.noEncontrado("Nota");
  const docente = await requireDocenteDeMateria(nota.matricula.materiaId);
  return { nota, docente };
}

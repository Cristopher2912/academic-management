/**
 * GET    /api/notas/:id   ver nota (estudiante dueño, su docente o admin)
 * PATCH  /api/notas/:id   cambiar valor (solo el docente de la materia; queda en auditoría)
 * DELETE /api/notas/:id   eliminar (solo el docente de la materia; la auditoría se conserva)
 */
import { db } from "@/lib/db";
import { conManejoDeErrores, errores } from "@/lib/errors";
import { idSchema } from "@/lib/validation/comunes";
import { notaActualizarSchema } from "@/lib/validation/notas";
import { requireAccesoEstudiante } from "@/server/authz";
import { verificarOrigen } from "@/server/security";
import { json, leerJson, opciones } from "@/server/http";
import { incluirNota, notaAJson, obtenerNotaEditable, registrarNota } from "@/server/services/notas";

type Ctx = { params: Promise<{ id: string }> };

export const GET = conManejoDeErrores(async (req: Request, { params }: Ctx) => {
  const id = idSchema.parse((await params).id);
  const nota = await db.nota.findUnique({ where: { id }, include: incluirNota });
  if (!nota) throw errores.noEncontrado("Nota");
  await requireAccesoEstudiante(nota.matricula.estudiante.id);
  return json(req, notaAJson(nota));
});

export const PATCH = conManejoDeErrores(async (req: Request, { params }: Ctx) => {
  verificarOrigen(req);
  const id = idSchema.parse((await params).id);
  const { valor } = notaActualizarSchema.parse(await leerJson(req));
  const { nota } = await obtenerNotaEditable(id);
  // Reutiliza registrarNota: misma validación, auditoría y notificación.
  const actualizada = await registrarNota({ matriculaId: nota.matriculaId, tipo: nota.tipo, valor });
  return json(req, actualizada);
});

export const DELETE = conManejoDeErrores(async (req: Request, { params }: Ctx) => {
  verificarOrigen(req);
  const id = idSchema.parse((await params).id);
  const { nota, docente } = await obtenerNotaEditable(id);
  await db.$transaction([
    db.auditoriaNota.create({
      data: { notaId: nota.id, usuarioId: docente.id, valorAnterior: nota.valor, valorNuevo: null, accion: "ELIMINAR" },
    }),
    db.nota.delete({ where: { id } }),
  ]);
  return new Response(null, { status: 204 });
});

export const OPTIONS = opciones;

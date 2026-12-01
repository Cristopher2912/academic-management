/**
 * API REST de notas – Responsable: Sarith Chamorro
 * GET  /api/notas?estudianteId=&materiaId=&periodo=&tipo=&q=&page=   listado (filtrado por rol)
 * POST /api/notas   registrar o actualizar nota (solo el DOCENTE de la materia). Notifica por WebSocket.
 */
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { conManejoDeErrores } from "@/lib/errors";
import { parametros } from "@/lib/validation/comunes";
import { notaListadoSchema, notaRegistrarSchema } from "@/lib/validation/notas";
import { requireAccesoEstudiante, requireUser } from "@/server/authz";
import { verificarOrigen } from "@/server/security";
import { json, leerJson, metaPaginacion, opciones, paginar } from "@/server/http";
import { filtroNotasPorRol, incluirNota, notaAJson, registrarNota } from "@/server/services/notas";

export const GET = conManejoDeErrores(async (req: Request) => {
  const usuario = await requireUser();
  const { q, estudianteId, materiaId, periodo, tipo, page, pageSize } = notaListadoSchema.parse(parametros(req.url));

  // Si se pide un estudiante concreto, se verifica que el usuario tenga acceso a él (A01).
  if (estudianteId) await requireAccesoEstudiante(estudianteId);

  const where: Prisma.NotaWhereInput = {
    AND: [
      filtroNotasPorRol(usuario),
      {
        ...(tipo && { tipo }),
        matricula: {
          ...(estudianteId && { estudianteId }),
          ...(materiaId && { materiaId }),
          ...(periodo && { periodo }),
          ...(q && { estudiante: { nombre: { contains: q, mode: "insensitive" } } }),
        },
      },
    ],
  };

  const [total, notas] = await Promise.all([
    db.nota.count({ where }),
    db.nota.findMany({ where, include: incluirNota, orderBy: { updatedAt: "desc" }, ...paginar(page, pageSize) }),
  ]);
  return json(req, { datos: notas.map(notaAJson), meta: metaPaginacion(total, page, pageSize) });
});

export const POST = conManejoDeErrores(async (req: Request) => {
  verificarOrigen(req);
  const datos = notaRegistrarSchema.parse(await leerJson(req));
  const nota = await registrarNota(datos);
  return json(req, nota, 201);
});

export const OPTIONS = opciones;

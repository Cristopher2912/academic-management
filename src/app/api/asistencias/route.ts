/**
 * API REST de asistencia – Responsable: Sarith Chamorro
 * GET  /api/asistencias?materiaId=&fecha=   lista de la clase (docente de la materia o admin)
 * POST /api/asistencias                     guardar la toma de asistencia de una fecha (docente)
 */
import { db } from "@/lib/db";
import { conManejoDeErrores, errores, HttpError } from "@/lib/errors";
import { parametros } from "@/lib/validation/comunes";
import { asistenciaListadoSchema, asistenciaRegistrarSchema } from "@/lib/validation/asistencia";
import { requireDocenteDeMateria, requireUser } from "@/server/authz";
import { verificarOrigen } from "@/server/security";
import { json, leerJson, opciones } from "@/server/http";

export const GET = conManejoDeErrores(async (req: Request) => {
  const usuario = await requireUser();
  const { materiaId, fecha } = asistenciaListadoSchema.parse(parametros(req.url));
  if (usuario.rol === "ESTUDIANTE") throw errores.prohibido();
  if (usuario.rol === "DOCENTE") await requireDocenteDeMateria(materiaId);

  const matriculas = await db.matricula.findMany({
    where: { materiaId },
    include: {
      estudiante: { select: { id: true, nombre: true } },
      asistencias: fecha ? { where: { fecha: new Date(`${fecha}T00:00:00.000Z`) } } : { orderBy: { fecha: "desc" } },
    },
    orderBy: { estudiante: { nombre: "asc" } },
  });

  const datos = matriculas.map((m) => ({
    matriculaId: m.id,
    estudiante: m.estudiante,
    asistencias: m.asistencias.map((a) => ({ fecha: a.fecha.toISOString().slice(0, 10), estado: a.estado })),
  }));
  return json(req, { datos });
});

export const POST = conManejoDeErrores(async (req: Request) => {
  verificarOrigen(req);
  const { materiaId, fecha, registros } = asistenciaRegistrarSchema.parse(await leerJson(req));
  await requireDocenteDeMateria(materiaId);

  // Todas las matrículas enviadas deben pertenecer a esa materia (evita modificar otras clases).
  const ids = registros.map((r) => r.matriculaId);
  const validas = await db.matricula.count({ where: { id: { in: ids }, materiaId } });
  if (validas !== new Set(ids).size) throw new HttpError(400, "Hay estudiantes que no pertenecen a la materia.");

  const dia = new Date(`${fecha}T00:00:00.000Z`);
  await db.$transaction(
    registros.map((r) =>
      db.asistencia.upsert({
        where: { matriculaId_fecha: { matriculaId: r.matriculaId, fecha: dia } },
        create: { matriculaId: r.matriculaId, fecha: dia, estado: r.estado },
        update: { estado: r.estado },
      }),
    ),
  );
  return json(req, { guardados: registros.length, fecha }, 201);
});

export const OPTIONS = opciones;

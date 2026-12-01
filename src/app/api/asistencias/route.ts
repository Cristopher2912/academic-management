/**
 * Attendance REST API – Owner: Sarith Chamorro
 * GET  /api/asistencias?materiaId=&fecha=   class list (the course teacher or admin)
 * POST /api/asistencias                     save the attendance for a date (teacher)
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

  // Every enrollment sent must belong to that course (prevents changing other classes).
  const ids = registros.map((r) => r.matriculaId);
  const validas = await db.matricula.count({ where: { id: { in: ids }, materiaId } });
  if (validas !== new Set(ids).size) throw new HttpError(400, "Some students do not belong to this course.");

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

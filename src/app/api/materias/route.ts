/**
 * API REST de materias – Responsable: Sarith Chamorro
 * GET  /api/materias?q=&docenteId=&page=&pageSize=  listado (cualquier usuario con sesión;
 *                                                   el docente ve solo las suyas)
 * POST /api/materias                                crear (solo ADMIN)
 */
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { conManejoDeErrores } from "@/lib/errors";
import { parametros } from "@/lib/validation/comunes";
import { materiaCrearSchema, materiaListadoSchema } from "@/lib/validation/materias";
import { requireRole, requireUser } from "@/server/authz";
import { verificarOrigen } from "@/server/security";
import { json, leerJson, metaPaginacion, opciones, paginar } from "@/server/http";
import { incluirMateria, validarDocente } from "@/server/services/materias";

export const GET = conManejoDeErrores(async (req: Request) => {
  const usuario = await requireUser();
  const { q, docenteId, page, pageSize } = materiaListadoSchema.parse(parametros(req.url));

  const where: Prisma.MateriaWhereInput = {
    ...(usuario.rol === "DOCENTE" ? { docenteId: usuario.id } : docenteId ? { docenteId } : {}),
    ...(usuario.rol === "ESTUDIANTE" && { matriculas: { some: { estudianteId: usuario.id } } }),
    ...(q && {
      OR: [
        { nombre: { contains: q, mode: "insensitive" } },
        { codigo: { contains: q, mode: "insensitive" } },
      ],
    }),
  };

  const [total, datos] = await Promise.all([
    db.materia.count({ where }),
    db.materia.findMany({ where, include: incluirMateria, orderBy: { codigo: "asc" }, ...paginar(page, pageSize) }),
  ]);
  return json(req, { datos, meta: metaPaginacion(total, page, pageSize) });
});

export const POST = conManejoDeErrores(async (req: Request) => {
  verificarOrigen(req);
  await requireRole("ADMIN");
  const datos = materiaCrearSchema.parse(await leerJson(req));
  await validarDocente(datos.docenteId);
  const materia = await db.materia.create({ data: datos, include: incluirMateria });
  return json(req, materia, 201);
});

export const OPTIONS = opciones;

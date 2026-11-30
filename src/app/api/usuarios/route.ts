/**
 * API REST de usuarios – Responsable: Sarith Chamorro
 * GET  /api/usuarios?q=&rol=&page=&pageSize=   listado paginado (solo ADMIN)
 * POST /api/usuarios                           crear usuario (solo ADMIN)
 */
import bcrypt from "bcryptjs";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { conManejoDeErrores } from "@/lib/errors";
import { parametros } from "@/lib/validation/comunes";
import { usuarioCrearSchema, usuarioListadoSchema } from "@/lib/validation/usuarios";
import { requireRole } from "@/server/authz";
import { verificarOrigen } from "@/server/security";
import { json, leerJson, metaPaginacion, opciones, paginar } from "@/server/http";
import { seleccionUsuario } from "@/server/services/usuarios";

export const GET = conManejoDeErrores(async (req: Request) => {
  await requireRole("ADMIN");
  const { q, rol, page, pageSize } = usuarioListadoSchema.parse(parametros(req.url));

  const where: Prisma.UserWhereInput = {
    ...(rol && { rol }),
    ...(q && {
      OR: [
        { nombre: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
      ],
    }),
  };

  const [total, datos] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({ where, select: seleccionUsuario, orderBy: { nombre: "asc" }, ...paginar(page, pageSize) }),
  ]);
  return json(req, { datos, meta: metaPaginacion(total, page, pageSize) });
});

export const POST = conManejoDeErrores(async (req: Request) => {
  verificarOrigen(req);
  await requireRole("ADMIN");
  const { password, ...datos } = usuarioCrearSchema.parse(await leerJson(req));
  const usuario = await db.user.create({
    data: { ...datos, passwordHash: await bcrypt.hash(password, 12) },
    select: seleccionUsuario,
  });
  return json(req, usuario, 201);
});

export const OPTIONS = opciones;

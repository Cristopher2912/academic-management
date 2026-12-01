/**
 * GET    /api/usuarios/:id   ver usuario (ADMIN o el propio usuario)
 * PATCH  /api/usuarios/:id   editar (solo ADMIN)
 * DELETE /api/usuarios/:id   eliminar (solo ADMIN, no a sí mismo)
 */
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { conManejoDeErrores, errores, HttpError } from "@/lib/errors";
import { idSchema } from "@/lib/validation/comunes";
import { usuarioActualizarSchema } from "@/lib/validation/usuarios";
import { requireRole, requireUser } from "@/server/authz";
import { verificarOrigen } from "@/server/security";
import { json, leerJson, opciones } from "@/server/http";
import { seleccionUsuario } from "@/server/services/usuarios";

type Ctx = { params: Promise<{ id: string }> };

export const GET = conManejoDeErrores(async (req: Request, { params }: Ctx) => {
  const id = idSchema.parse((await params).id);
  const usuario = await requireUser();
  if (usuario.rol !== "ADMIN" && usuario.id !== id) throw errores.prohibido();
  const encontrado = await db.user.findUnique({ where: { id }, select: seleccionUsuario });
  if (!encontrado) throw errores.noEncontrado("Usuario");
  return json(req, encontrado);
});

export const PATCH = conManejoDeErrores(async (req: Request, { params }: Ctx) => {
  verificarOrigen(req);
  await requireRole("ADMIN");
  const id = idSchema.parse((await params).id);
  const { password, ...cambios } = usuarioActualizarSchema.parse(await leerJson(req));
  const actualizado = await db.user.update({
    where: { id },
    data: { ...cambios, ...(password && { passwordHash: await bcrypt.hash(password, 12) }) },
    select: seleccionUsuario,
  });
  return json(req, actualizado);
});

export const DELETE = conManejoDeErrores(async (req: Request, { params }: Ctx) => {
  verificarOrigen(req);
  const admin = await requireRole("ADMIN");
  const id = idSchema.parse((await params).id);
  if (id === admin.id) throw new HttpError(400, "No puedes eliminar tu propia cuenta.");
  await db.user.delete({ where: { id } });
  return new Response(null, { status: 204 });
});

export const OPTIONS = opciones;

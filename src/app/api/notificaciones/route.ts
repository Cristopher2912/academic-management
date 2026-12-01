/**
 * GET   /api/notificaciones          the user's latest 20 + unread count
 * PATCH /api/notificaciones          { ids: [...] } or { todas: true } (own notifications only)
 */
import { z } from "zod";
import { db } from "@/lib/db";
import { conManejoDeErrores } from "@/lib/errors";
import { idSchema } from "@/lib/validation/comunes";
import { requireUser } from "@/server/authz";
import { verificarOrigen } from "@/server/security";
import { json, leerJson, opciones } from "@/server/http";

const marcarSchema = z.union([
  z.object({ ids: z.array(idSchema).min(1).max(100) }),
  z.object({ todas: z.literal(true) }),
]);

export const GET = conManejoDeErrores(async (req: Request) => {
  const usuario = await requireUser();
  const [datos, sinLeer] = await Promise.all([
    db.notificacion.findMany({ where: { usuarioId: usuario.id }, orderBy: { createdAt: "desc" }, take: 20 }),
    db.notificacion.count({ where: { usuarioId: usuario.id, leida: false } }),
  ]);
  return json(req, { datos, sinLeer });
});

export const PATCH = conManejoDeErrores(async (req: Request) => {
  verificarOrigen(req);
  const usuario = await requireUser();
  const seleccion = marcarSchema.parse(await leerJson(req));
  // usuarioId in the filter: nobody can mark another person's notifications.
  const { count } = await db.notificacion.updateMany({
    where: {
      usuarioId: usuario.id,
      leida: false,
      ...("ids" in seleccion ? { id: { in: seleccion.ids } } : {}),
    },
    data: { leida: true },
  });
  return json(req, { actualizadas: count });
});

export const OPTIONS = opciones;

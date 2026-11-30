/**
 * GET   /api/notificaciones          últimas 20 del usuario + cantidad sin leer
 * PATCH /api/notificaciones          { ids: [...] } o { todas: true } (solo las propias)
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
  // usuarioId en el filtro: no se pueden marcar notificaciones de otra persona.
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

/**
 * DELETE /api/matriculas/:id   cancel an enrollment (ADMIN only). Cascades to its grades and attendance.
 */
import { db } from "@/lib/db";
import { conManejoDeErrores } from "@/lib/errors";
import { idSchema } from "@/lib/validation/comunes";
import { requireRole } from "@/server/authz";
import { verificarOrigen } from "@/server/security";
import { opciones } from "@/server/http";

type Ctx = { params: Promise<{ id: string }> };

export const DELETE = conManejoDeErrores(async (req: Request, { params }: Ctx) => {
  verificarOrigen(req);
  await requireRole("ADMIN");
  const id = idSchema.parse((await params).id);
  await db.matricula.delete({ where: { id } });
  return new Response(null, { status: 204 });
});

export const OPTIONS = opciones;

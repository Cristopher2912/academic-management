/**
 * GET /api/users/:id reads a user (ADMIN or the user).
 * PATCH edits a user (ADMIN); DELETE removes a user (ADMIN, excluding themselves).
 */
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { withErrorHandling, errors, HttpError } from "@/lib/errors";
import { idSchema } from "@/lib/validation/common";
import { userUpdateSchema } from "@/lib/validation/users";
import { requireRole, requireUser } from "@/server/authz";
import { verifyOrigin } from "@/server/security";
import { json, readJson, options } from "@/server/http";
import { userSelection } from "@/server/services/users";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorHandling(async (req: Request, { params }: Ctx) => {
  const id = idSchema.parse((await params).id);
  const user = await requireUser();
  if (user.role !== "ADMIN" && user.id !== id) throw errors.forbidden();
  const encontrado = await db.user.findUnique({ where: { id }, select: userSelection });
  if (!encontrado) throw errors.notFound("UserRecord");
  return json(req, encontrado);
});

export const PATCH = withErrorHandling(async (req: Request, { params }: Ctx) => {
  verifyOrigin(req);
  await requireRole("ADMIN");
  const id = idSchema.parse((await params).id);
  const { password, ...changes } = userUpdateSchema.parse(await readJson(req));
  const updated = await db.user.update({
    where: { id },
    data: { ...changes, ...(password && { passwordHash: await bcrypt.hash(password, 12) }) },
    select: userSelection,
  });
  return json(req, updated);
});

export const DELETE = withErrorHandling(async (req: Request, { params }: Ctx) => {
  verifyOrigin(req);
  const admin = await requireRole("ADMIN");
  const id = idSchema.parse((await params).id);
  if (id === admin.id) throw new HttpError(400, "You cannot delete your own account.");
  await db.user.delete({ where: { id } });
  return new Response(null, { status: 204 });
});

export const OPTIONS = options;

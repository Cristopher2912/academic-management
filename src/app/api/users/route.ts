/**
 * GET /api/users?q=&role=&page=&pageSize= lists users with pagination (ADMIN).
 * POST creates a user (ADMIN).
 */
import bcrypt from "bcryptjs";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { withErrorHandling } from "@/lib/errors";
import { queryParameters } from "@/lib/validation/common";
import { userCreateSchema, userListSchema } from "@/lib/validation/users";
import { requireRole } from "@/server/authz";
import { verifyOrigin } from "@/server/security";
import { json, readJson, paginationMeta, options, paginate } from "@/server/http";
import { userSelection } from "@/server/services/users";

export const GET = withErrorHandling(async (req: Request) => {
  await requireRole("ADMIN");
  const { q, role, page, pageSize } = userListSchema.parse(queryParameters(req.url));

  const where: Prisma.UserWhereInput = {
    ...(role && { role }),
    ...(q && {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
      ],
    }),
  };

  const [total, data] = await Promise.all([
    db.user.count({ where }),
    db.user.findMany({ where, select: userSelection, orderBy: { name: "asc" }, ...paginate(page, pageSize) }),
  ]);
  return json(req, { data, meta: paginationMeta(total, page, pageSize) });
});

export const POST = withErrorHandling(async (req: Request) => {
  verifyOrigin(req);
  await requireRole("ADMIN");
  const { password, ...data } = userCreateSchema.parse(await readJson(req));
  const user = await db.user.create({
    data: { ...data, passwordHash: await bcrypt.hash(password, 12) },
    select: userSelection,
  });
  return json(req, user, 201);
});

export const OPTIONS = options;

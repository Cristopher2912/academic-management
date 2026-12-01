/**
 * DELETE /api/enrollments/:id cancels an enrollment (ADMIN), cascading grades and attendance records.
 */
import { db } from "@/lib/db";
import { withErrorHandling } from "@/lib/errors";
import { idSchema } from "@/lib/validation/common";
import { requireRole } from "@/server/authz";
import { verifyOrigin } from "@/server/security";
import { options } from "@/server/http";

type Ctx = { params: Promise<{ id: string }> };

export const DELETE = withErrorHandling(async (req: Request, { params }: Ctx) => {
  verifyOrigin(req);
  await requireRole("ADMIN");
  const id = idSchema.parse((await params).id);
  await db.enrollment.delete({ where: { id } });
  return new Response(null, { status: 204 });
});

export const OPTIONS = options;

/**
 * GET /api/courses/:id returns a course to its teacher, enrolled student, or ADMIN.
 * PATCH edits and DELETE removes a course (ADMIN).
 */
import { db } from "@/lib/db";
import { withErrorHandling, errors } from "@/lib/errors";
import { idSchema } from "@/lib/validation/common";
import { courseUpdateSchema } from "@/lib/validation/courses";
import { requireRole, requireUser } from "@/server/authz";
import { verifyOrigin } from "@/server/security";
import { json, readJson, options } from "@/server/http";
import { courseInclude, validateTeacher } from "@/server/services/courses";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorHandling(async (req: Request, { params }: Ctx) => {
  const user = await requireUser();
  const id = idSchema.parse((await params).id);
  const course = await db.course.findUnique({ where: { id }, include: courseInclude });
  if (!course) throw errors.notFound("Course");

  if (user.role === "TEACHER" && course.teacherId !== user.id) throw errors.forbidden();
  if (user.role === "STUDENT") {
    const enrolled = await db.enrollment.findFirst({ where: { courseId: id, studentId: user.id } });
    if (!enrolled) throw errors.forbidden();
  }
  return json(req, course);
});

export const PATCH = withErrorHandling(async (req: Request, { params }: Ctx) => {
  verifyOrigin(req);
  await requireRole("ADMIN");
  const id = idSchema.parse((await params).id);
  const changes = courseUpdateSchema.parse(await readJson(req));
  if (changes.teacherId) await validateTeacher(changes.teacherId);
  const course = await db.course.update({ where: { id }, data: changes, include: courseInclude });
  return json(req, course);
});

export const DELETE = withErrorHandling(async (req: Request, { params }: Ctx) => {
  verifyOrigin(req);
  await requireRole("ADMIN");
  const id = idSchema.parse((await params).id);
  await db.course.delete({ where: { id } });
  return new Response(null, { status: 204 });
});

export const OPTIONS = options;

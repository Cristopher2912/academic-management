/**
 * GET /api/enrollments?courseId=&studentId=&period=&q=&page= lists enrollments scoped by role.
 * POST creates an enrollment (ADMIN).
 */
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { withErrorHandling, HttpError } from "@/lib/errors";
import { queryParameters } from "@/lib/validation/common";
import { enrollmentCreateSchema, enrollmentListSchema } from "@/lib/validation/enrollments";
import { requireRole, requireUser } from "@/server/authz";
import { verifyOrigin } from "@/server/security";
import { json, readJson, paginationMeta, options, paginate } from "@/server/http";

const incluir = {
  student: { select: { id: true, name: true, email: true } },
  course: { select: { id: true, code: true, name: true } },
} satisfies Prisma.EnrollmentInclude;

export const GET = withErrorHandling(async (req: Request) => {
  const user = await requireUser();
  const { q, courseId, studentId, period, page, pageSize } = enrollmentListSchema.parse(queryParameters(req.url));

  const where: Prisma.EnrollmentWhereInput = {
    ...(courseId && { courseId }),
    ...(studentId && { studentId }),
    ...(period && { period }),
    // Role restriction (A01) always applies, even when the client sends other filters.
    ...(user.role === "STUDENT" && { studentId: user.id }),
    ...(user.role === "TEACHER" && { course: { teacherId: user.id } }),
    ...(q && { student: { name: { contains: q, mode: "insensitive" } } }),
  };

  const [total, data] = await Promise.all([
    db.enrollment.count({ where }),
    db.enrollment.findMany({
      where,
      include: incluir,
      orderBy: [{ course: { code: "asc" } }, { student: { name: "asc" } }],
      ...paginate(page, pageSize),
    }),
  ]);
  return json(req, { data, meta: paginationMeta(total, page, pageSize) });
});

export const POST = withErrorHandling(async (req: Request) => {
  verifyOrigin(req);
  await requireRole("ADMIN");
  const data = enrollmentCreateSchema.parse(await readJson(req));
  const student = await db.user.findUnique({ where: { id: data.studentId }, select: { role: true } });
  if (student?.role !== "STUDENT") throw new HttpError(400, "Only students can be enrolled.");
  // A duplicate enrollment raises Prisma P2002 → 409 Conflict.
  const enrollment = await db.enrollment.create({ data: data, include: incluir });
  return json(req, enrollment, 201);
});

export const OPTIONS = options;

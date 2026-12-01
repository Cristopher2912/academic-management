/**
 * GET /api/grades?studentId=&courseId=&period=&type=&q=&page= lists grades scoped by role.
 * POST records or updates a grade (course teacher) and sends a WebSocket notification.
 */
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { withErrorHandling } from "@/lib/errors";
import { queryParameters } from "@/lib/validation/common";
import { gradeListSchema, gradeCreateSchema } from "@/lib/validation/grades";
import { requireStudentAccess, requireUser } from "@/server/authz";
import { verifyOrigin } from "@/server/security";
import { json, readJson, paginationMeta, options, paginate } from "@/server/http";
import { gradeFilterByRole, gradeInclude, serializeGrade, recordGrade } from "@/server/services/grades";

export const GET = withErrorHandling(async (req: Request) => {
  const user = await requireUser();
  const { q, studentId, courseId, period, type, page, pageSize } = gradeListSchema.parse(queryParameters(req.url));

  // When a specific student is requested, verify user access to that student (A01).
  if (studentId) await requireStudentAccess(studentId);

  const where: Prisma.GradeWhereInput = {
    AND: [
      gradeFilterByRole(user),
      {
        ...(type && { type }),
        enrollment: {
          ...(studentId && { studentId }),
          ...(courseId && { courseId }),
          ...(period && { period }),
          ...(q && { student: { name: { contains: q, mode: "insensitive" } } }),
        },
      },
    ],
  };

  const [total, grades] = await Promise.all([
    db.grade.count({ where }),
    db.grade.findMany({ where, include: gradeInclude, orderBy: { updatedAt: "desc" }, ...paginate(page, pageSize) }),
  ]);
  return json(req, { data: grades.map(serializeGrade), meta: paginationMeta(total, page, pageSize) });
});

export const POST = withErrorHandling(async (req: Request) => {
  verifyOrigin(req);
  const data = gradeCreateSchema.parse(await readJson(req));
  const grade = await recordGrade(data);
  return json(req, grade, 201);
});

export const OPTIONS = options;

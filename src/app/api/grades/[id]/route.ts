/**
 * GET /api/grades/:id reads a grade (owning student, teacher, or ADMIN).
 * PATCH changes its value and DELETE removes it (course teacher); both preserve audit history.
 */
import { db } from "@/lib/db";
import { withErrorHandling, errors } from "@/lib/errors";
import { idSchema } from "@/lib/validation/common";
import { gradeUpdateSchema } from "@/lib/validation/grades";
import { requireStudentAccess } from "@/server/authz";
import { verifyOrigin } from "@/server/security";
import { json, readJson, options } from "@/server/http";
import { gradeInclude, serializeGrade, getEditableGrade, recordGrade } from "@/server/services/grades";

type Ctx = { params: Promise<{ id: string }> };

export const GET = withErrorHandling(async (req: Request, { params }: Ctx) => {
  const id = idSchema.parse((await params).id);
  const grade = await db.grade.findUnique({ where: { id }, include: gradeInclude });
  if (!grade) throw errors.notFound("Grade");
  await requireStudentAccess(grade.enrollment.student.id);
  return json(req, serializeGrade(grade));
});

export const PATCH = withErrorHandling(async (req: Request, { params }: Ctx) => {
  verifyOrigin(req);
  const id = idSchema.parse((await params).id);
  const { value } = gradeUpdateSchema.parse(await readJson(req));
  const { grade } = await getEditableGrade(id);
  // Reuse recordGrade for consistent validation, auditing, and notification.
  const updated = await recordGrade({ enrollmentId: grade.enrollmentId, type: grade.type, value });
  return json(req, updated);
});

export const DELETE = withErrorHandling(async (req: Request, { params }: Ctx) => {
  verifyOrigin(req);
  const id = idSchema.parse((await params).id);
  const { grade, teacher } = await getEditableGrade(id);
  await db.$transaction([
    db.gradeAudit.create({
      data: { gradeId: grade.id, userId: teacher.id, previousValue: grade.value, newValue: null, action: "DELETE" },
    }),
    db.grade.delete({ where: { id } }),
  ]);
  return new Response(null, { status: 204 });
});

export const OPTIONS = options;

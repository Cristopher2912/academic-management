/**
 * Grade business rules — Sarith Chamorro.
 * Shared by REST, GraphQL, and SOAP to keep behavior consistent.
 */
import type { Prisma, GradeType } from "@prisma/client";
import { db } from "@/lib/db";
import { errors } from "@/lib/errors";
import { notifyUser } from "@/server/notify";
import { requireCourseTeacher, type SessionUser } from "@/server/authz";

const TYPE_LABEL: Record<GradeType, string> = { MIDTERM1: "Midterm 1", MIDTERM2: "Midterm 2", FINAL: "Final" };

export const gradeInclude = {
  enrollment: {
    select: {
      period: true,
      student: { select: { id: true, name: true } },
      course: { select: { id: true, code: true, name: true } },
    },
  },
} satisfies Prisma.GradeInclude;

type GradeWithRelations = Prisma.GradeGetPayload<{ include: typeof gradeInclude }>;

/** Convert Prisma Decimal values to numbers for JSON. */
export function serializeGrade(n: GradeWithRelations) {
  return {
    id: n.id,
    type: n.type,
    value: Number(n.value),
    period: n.enrollment.period,
    student: n.enrollment.student,
    course: n.enrollment.course,
    updatedAt: n.updatedAt.toISOString(),
  };
}

/** Filter by role: students see their own grades, teachers see grades for their courses (A01). */
export function gradeFilterByRole(user: SessionUser): Prisma.GradeWhereInput {
  if (user.role === "STUDENT") return { enrollment: { studentId: user.id } };
  if (user.role === "TEACHER") return { enrollment: { course: { teacherId: user.id } } };
  return {};
}

/**
 * Record or update a grade (upsert by enrollment and type).
 * Restricted to the course teacher. Persist an audit entry and notify the student.
 */
export async function recordGrade(data: { enrollmentId: string; type: GradeType; value: number }) {
  const enrollment = await db.enrollment.findUnique({
    where: { id: data.enrollmentId },
    select: { id: true, studentId: true, courseId: true, course: { select: { name: true } } },
  });
  if (!enrollment) throw errors.forbidden(); // do not reveal whether the enrollment exists
  const teacher = await requireCourseTeacher(enrollment.courseId);

  const previous = await db.grade.findUnique({
    where: { enrollmentId_type: { enrollmentId: data.enrollmentId, type: data.type } },
    select: { value: true },
  });

  // Transaction: persist the grade and audit entry together, or neither.
  const grade = await db.$transaction(async (tx) => {
    const saved = await tx.grade.upsert({
      where: { enrollmentId_type: { enrollmentId: data.enrollmentId, type: data.type } },
      create: { enrollmentId: data.enrollmentId, type: data.type, value: data.value, recordedById: teacher.id },
      update: { value: data.value, recordedById: teacher.id },
      include: gradeInclude,
    });
    await tx.gradeAudit.create({
      data: {
        gradeId: saved.id,
        userId: teacher.id,
        previousValue: previous?.value ?? null,
        newValue: data.value,
        action: previous ? "UPDATE" : "CREATE",
      },
    });
    return saved;
  });

  await notifyUser(
    enrollment.studentId,
    "Grade published",
    `Your ${TYPE_LABEL[data.type]} grade for ${enrollment.course.name} was published: ${data.value.toFixed(2)}.`,
  );

  return serializeGrade(grade);
}

/** Find a grade and verify that the current teacher may modify it. */
export async function getEditableGrade(id: string) {
  const grade = await db.grade.findUnique({ where: { id }, include: { enrollment: { select: { courseId: true } } } });
  if (!grade) throw errors.notFound("Grade");
  const teacher = await requireCourseTeacher(grade.enrollment.courseId);
  return { grade, teacher };
}

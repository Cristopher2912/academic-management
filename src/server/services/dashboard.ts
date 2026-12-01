/**
 * Dashboard indicators (RF-06) — Cristopher Alquinga.
 * Calculated on the server and scoped to the current user role.
 */
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import type { SessionUser } from "@/server/authz";

export async function getIndicators(user: SessionUser) {
  const scope: Prisma.EnrollmentWhereInput =
    user.role === "STUDENT"
      ? { studentId: user.id }
      : user.role === "TEACHER"
        ? { course: { teacherId: user.id } }
        : {};

  const enrollments = await db.enrollment.findMany({
    where: scope,
    select: {
      studentId: true,
      course: { select: { code: true, name: true } },
      grades: { select: { value: true } },
      attendanceRecords: { select: { state: true } },
    },
  });

  const average = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
  const allGrades = enrollments.flatMap((m) => m.grades.map((n) => Number(n.value)));
  const attendanceRecords = enrollments.flatMap((m) => m.attendanceRecords);
  const presentCount = attendanceRecords.filter((a) => a.state !== "ABSENT").length;

  // Average by course for the bar chart.
  const byCourse = new Map<string, { name: string; grades: number[] }>();
  for (const m of enrollments) {
    const current = byCourse.get(m.course.code) ?? { name: m.course.name, grades: [] };
    current.grades.push(...m.grades.map((n) => Number(n.value)));
    byCourse.set(m.course.code, current);
  }

  return {
    overallAverage: average(allGrades),
    attendance: attendanceRecords.length ? Math.round((presentCount / attendanceRecords.length) * 100) : 0,
    students: new Set(enrollments.map((m) => m.studentId)).size,
    courses: byCourse.size,
    recordedGrades: allGrades.length,
    byCourse: [...byCourse.entries()]
      .map(([code, v]) => ({ code, name: v.name, average: average(v.grades) }))
      .sort((a, b) => a.code.localeCompare(b.code)),
  };
}

// Student grades matching the GET /api/grades response for prefetch and hydration.
import { db } from "@/lib/db";
import { gradeInclude, serializeGrade } from "@/server/services/grades";

export async function studentGrades(studentId: string, period: string) {
  const grades = await db.grade.findMany({
    where: { enrollment: { studentId, period } },
    include: gradeInclude,
    orderBy: [{ enrollment: { course: { code: "asc" } } }, { type: "asc" }],
  });
  return { data: grades.map(serializeGrade) };
}

export const studentGradeKeys = (studentId: string, period: string) => ["grades", "student", studentId, period] as const;

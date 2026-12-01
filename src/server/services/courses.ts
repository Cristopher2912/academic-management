// Shared course utilities.
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { HttpError } from "@/lib/errors";

export const courseInclude = {
  teacher: { select: { id: true, name: true } },
  degreeProgram: { select: { id: true, name: true } },
  _count: { select: { enrollments: true } },
} satisfies Prisma.CourseInclude;

/** The assigned teacher must exist and have the TEACHER role. */
export async function validateTeacher(teacherId: string) {
  const teacher = await db.user.findUnique({ where: { id: teacherId }, select: { role: true } });
  if (teacher?.role !== "TEACHER") throw new HttpError(400, "The assigned teacher is not valid.");
}

/**
 * Server authorization — Kevin Tenorio (RF-02, MON-03, OWASP A01).
 * Deny by default; check every route handler, server action, and resolver.
 * Verify both roles and ownership: students see their own records; teachers manage their own courses.
 */
import type { Role } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { errors } from "@/lib/errors";

export type SessionUser = { id: string; role: Role; name: string; email: string };

/** Current session user, or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  const u = session?.user;
  if (!u?.id || !u.role) return null;
  return { id: u.id, role: u.role, name: u.name ?? "", email: u.email ?? "" };
}

/** Require a signed-in session (401 otherwise). */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw errors.unauthenticated();
  return user;
}

/** Require one of the specified roles (403 otherwise). */
export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) throw errors.forbidden();
  return user;
}

/** Can this user view the academic data for this student? */
export async function canViewStudent(user: SessionUser, studentId: string): Promise<boolean> {
  if (user.role === "ADMIN") return true;
  if (user.role === "STUDENT") return user.id === studentId;
  // Teachers may access only students enrolled in one of their courses.
  const enrollment = await db.enrollment.findFirst({
    where: { studentId, course: { teacherId: user.id } },
    select: { id: true },
  });
  return enrollment !== null;
}

/** Require access to student data (the student, their teacher, or an administrator). */
export async function requireStudentAccess(studentId: string): Promise<SessionUser> {
  const user = await requireUser();
  if (!(await canViewStudent(user, studentId))) throw errors.forbidden();
  return user;
}

/** Require the assigned course TEACHER to record grades and attendance. */
export async function requireCourseTeacher(courseId: string): Promise<SessionUser> {
  const user = await requireRole("TEACHER");
  const course = await db.course.findUnique({ where: { id: courseId }, select: { teacherId: true } });
  // Return 403 for nonexistent courses too, without revealing which IDs exist.
  if (!course || course.teacherId !== user.id) throw errors.forbidden();
  return user;
}

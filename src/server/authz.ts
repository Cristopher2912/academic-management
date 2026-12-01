/**
 * Server-side authorization – Owner: Kevin Tenorio (RF-02, MON-03, OWASP A01)
 *
 * Principles:
 * 1. Deny by default: if there is no explicit rule allowing access, respond with 403.
 * 2. Checked in EVERY route handler, server action, and resolver, not only on pages.
 * 3. Beyond roles, verify data OWNERSHIP (a student only sees their own data,
 *    a teacher only manages their own courses).
 */
import type { Role } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { errors } from "@/lib/errors";

export type SessionUser = { id: string; role: Role; name: string; email: string };

/** Current session user or null. */
export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth();
  const u = session?.user;
  if (!u?.id || !u.role) return null;
  return { id: u.id, role: u.role, name: u.name ?? "", email: u.email ?? "" };
}

/** Requires an active session (401 if unauthenticated). */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) throw errors.unauthenticated();
  return user;
}

/** Requires one of the specified roles (403 if missing). */
export async function requireRole(...roles: Role[]): Promise<SessionUser> {
  const user = await requireUser();
  if (!roles.includes(user.role)) throw errors.forbidden();
  return user;
}

/** Can this user view the academic records of that student? */
export async function canViewStudent(user: SessionUser, studentId: string): Promise<boolean> {
  if (user.role === "ADMIN") return true;
  if (user.role === "STUDENT") return user.id === studentId;
  // Teacher: only if the student is enrolled in any of their courses.
  const enrollment = await db.enrollment.findFirst({
    where: { studentId, course: { teacherId: user.id } },
    select: { id: true },
  });
  return enrollment !== null;
}

/** Requires access to a student's records (owner, their teacher, or admin). */
export async function requireStudentAccess(studentId: string): Promise<SessionUser> {
  const user = await requireUser();
  if (!(await canViewStudent(user, studentId))) throw errors.forbidden();
  return user;
}

/** Requires the user to be the TEACHER teaching that course (to record grades and attendance). */
export async function requireCourseTeacher(courseId: string): Promise<SessionUser> {
  const user = await requireRole("TEACHER");
  const course = await db.course.findUnique({ where: { id: courseId }, select: { teacherId: true } });
  // If the course does not exist, also respond with 403 so existing IDs are not leaked.
  if (!course || course.teacherId !== user.id) throw errors.forbidden();
  return user;
}

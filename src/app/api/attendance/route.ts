/**
 * GET /api/attendance?courseId=&date= lists a class (course teacher or administrator).
 * POST /api/attendance saves attendance for a date (course teacher).
 */
import { db } from "@/lib/db";
import { withErrorHandling, errors, HttpError } from "@/lib/errors";
import { queryParameters } from "@/lib/validation/common";
import { attendanceListSchema, attendanceCreateSchema } from "@/lib/validation/attendance";
import { requireCourseTeacher, requireUser } from "@/server/authz";
import { verifyOrigin } from "@/server/security";
import { json, readJson, options } from "@/server/http";

export const GET = withErrorHandling(async (req: Request) => {
  const user = await requireUser();
  const { courseId, date } = attendanceListSchema.parse(queryParameters(req.url));
  if (user.role === "STUDENT") throw errors.forbidden();
  if (user.role === "TEACHER") await requireCourseTeacher(courseId);

  const enrollments = await db.enrollment.findMany({
    where: { courseId },
    include: {
      student: { select: { id: true, name: true } },
      attendanceRecords: date ? { where: { date: new Date(`${date}T00:00:00.000Z`) } } : { orderBy: { date: "desc" } },
    },
    orderBy: { student: { name: "asc" } },
  });

  const data = enrollments.map((m) => ({
    enrollmentId: m.id,
    student: m.student,
    attendanceRecords: m.attendanceRecords.map((a) => ({ date: a.date.toISOString().slice(0, 10), state: a.state })),
  }));
  return json(req, { data });
});

export const POST = withErrorHandling(async (req: Request) => {
  verifyOrigin(req);
  const { courseId, date, entries } = attendanceCreateSchema.parse(await readJson(req));
  await requireCourseTeacher(courseId);

  // All submitted enrollments must belong to this course to prevent changes to other classes.
  const ids = entries.map((r) => r.enrollmentId);
  const validCount = await db.enrollment.count({ where: { id: { in: ids }, courseId } });
  if (validCount !== new Set(ids).size) throw new HttpError(400, "Some students do not belong to this course.");

  const day = new Date(`${date}T00:00:00.000Z`);
  await db.$transaction(
    entries.map((r) =>
      db.attendance.upsert({
        where: { enrollmentId_date: { enrollmentId: r.enrollmentId, date: day } },
        create: { enrollmentId: r.enrollmentId, date: day, state: r.state },
        update: { state: r.state },
      }),
    ),
  );
  return json(req, { savedCount: entries.length, date }, 201);
});

export const OPTIONS = options;

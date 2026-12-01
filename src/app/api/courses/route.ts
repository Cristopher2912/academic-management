/**
 * GET /api/courses?q=&teacherId=&page=&pageSize= lists courses for the current user.
 * Teachers see their courses; students see enrolled courses. POST creates a course (ADMIN).
 */
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { withErrorHandling } from "@/lib/errors";
import { queryParameters } from "@/lib/validation/common";
import { courseCreateSchema, courseListSchema } from "@/lib/validation/courses";
import { requireRole, requireUser } from "@/server/authz";
import { verifyOrigin } from "@/server/security";
import { json, readJson, paginationMeta, options, paginate } from "@/server/http";
import { courseInclude, validateTeacher } from "@/server/services/courses";

export const GET = withErrorHandling(async (req: Request) => {
  const user = await requireUser();
  const { q, teacherId, page, pageSize } = courseListSchema.parse(queryParameters(req.url));

  const where: Prisma.CourseWhereInput = {
    ...(user.role === "TEACHER" ? { teacherId: user.id } : teacherId ? { teacherId } : {}),
    ...(user.role === "STUDENT" && { enrollments: { some: { studentId: user.id } } }),
    ...(q && {
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { code: { contains: q, mode: "insensitive" } },
      ],
    }),
  };

  const [total, data] = await Promise.all([
    db.course.count({ where }),
    db.course.findMany({ where, include: courseInclude, orderBy: { code: "asc" }, ...paginate(page, pageSize) }),
  ]);
  return json(req, { data, meta: paginationMeta(total, page, pageSize) });
});

export const POST = withErrorHandling(async (req: Request) => {
  verifyOrigin(req);
  await requireRole("ADMIN");
  const data = courseCreateSchema.parse(await readJson(req));
  await validateTeacher(data.teacherId);
  const course = await db.course.create({ data: data, include: courseInclude });
  return json(req, course, 201);
});

export const OPTIONS = options;

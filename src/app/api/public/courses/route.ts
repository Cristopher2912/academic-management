/**
 * GET /api/public/courses exposes a public, read-only Jamstack catalog.
 * Does not require a session, use cookies, or return personal data.
 */
import { db } from "@/lib/db";
import { withErrorHandling } from "@/lib/errors";
import { publicCorsHeaders } from "@/server/security";

export const GET = withErrorHandling(async () => {
  const courses = await db.course.findMany({
    select: {
      code: true,
      name: true,
      credits: true,
      semester: true,
      degreeProgram: { select: { name: true, slug: true } },
      teacher: { select: { name: true } },
    },
    orderBy: { code: "asc" },
  });
  return Response.json(
    { data: courses, generatedAt: new Date().toISOString() },
    { headers: { ...publicCorsHeaders, "Cache-Control": "public, max-age=300" } },
  );
});

export function OPTIONS() {
  return new Response(null, { status: 204, headers: publicCorsHeaders });
}

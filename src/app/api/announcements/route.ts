/**
 * GET /api/announcements lists public announcements.
 * POST publishes an announcement (ADMIN) and invalidates its ISR page.
 */
import { revalidatePath, revalidateTag } from "next/cache";
import { db } from "@/lib/db";
import { withErrorHandling } from "@/lib/errors";
import { announcementCreateSchema } from "@/lib/validation/announcements";
import { requireRole } from "@/server/authz";
import { verifyOrigin } from "@/server/security";
import { json, readJson, options } from "@/server/http";

export const GET = withErrorHandling(async () => {
  const data = await db.announcement.findMany({ orderBy: { publishedAt: "desc" }, take: 20 });
  // Public data may be cached for 60 seconds.
  return Response.json({ data }, { headers: { "Cache-Control": "public, max-age=60" } });
});

export const POST = withErrorHandling(async (req: Request) => {
  verifyOrigin(req);
  await requireRole("ADMIN");
  const data = announcementCreateSchema.parse(await readJson(req));
  const announcement = await db.announcement.create({ data: data });

  // On-demand ISR: invalidate /announcements so the next visit regenerates it.
  revalidateTag("announcements", "max");
  revalidatePath("/announcements");
  return json(req, announcement, 201);
});

export const OPTIONS = options;

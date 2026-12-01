/**
 * GET /api/notifications returns the latest 20 notifications and unread count.
 * PATCH accepts { ids: [...] } or { all: true } and marks only the current user notifications as read.
 */
import { z } from "zod";
import { db } from "@/lib/db";
import { withErrorHandling } from "@/lib/errors";
import { idSchema } from "@/lib/validation/common";
import { requireUser } from "@/server/authz";
import { verifyOrigin } from "@/server/security";
import { json, readJson, options } from "@/server/http";

const markReadSchema = z.union([
  z.object({ ids: z.array(idSchema).min(1).max(100) }),
  z.object({ all: z.literal(true) }),
]);

export const GET = withErrorHandling(async (req: Request) => {
  const user = await requireUser();
  const [data, unread] = await Promise.all([
    db.notification.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" }, take: 20 }),
    db.notification.count({ where: { userId: user.id, read: false } }),
  ]);
  return json(req, { data, unread });
});

export const PATCH = withErrorHandling(async (req: Request) => {
  verifyOrigin(req);
  const user = await requireUser();
  const selection = markReadSchema.parse(await readJson(req));
  // Filter by userId to prevent marking another person’s notifications as read.
  const { count } = await db.notification.updateMany({
    where: {
      userId: user.id,
      read: false,
      ...("ids" in selection ? { id: { in: selection.ids } } : {}),
    },
    data: { read: true },
  });
  return json(req, { updated: count });
});

export const OPTIONS = options;

// Institutional announcement validation for the ISR /announcements page.
import { z } from "zod";

export const announcementCreateSchema = z.object({
  title: z.string().trim().min(5, "At least 5 characters").max(120),
  content: z.string().trim().min(10, "At least 10 characters").max(2000),
});

export type AnnouncementCreate = z.infer<typeof announcementCreateSchema>;

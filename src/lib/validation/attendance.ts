// Attendance validation: one record per enrolled student.
import { z } from "zod";
import { idSchema } from "./common";

export const attendanceStatusSchema = z.enum(["PRESENT", "ABSENT", "LATE"]);

export const attendanceCreateSchema = z.object({
  courseId: idSchema,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date in YYYY-MM-DD format"),
  entries: z
    .array(z.object({ enrollmentId: idSchema, state: attendanceStatusSchema }))
    .min(1, "Record at least one student")
    .max(200),
});

export const attendanceListSchema = z.object({
  courseId: idSchema,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export type AttendanceCreate = z.infer<typeof attendanceCreateSchema>;

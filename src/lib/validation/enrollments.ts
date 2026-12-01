// Enrollment validation.
import { z } from "zod";
import { idSchema, listSchema, periodSchema } from "./common";

export const enrollmentCreateSchema = z.object({
  studentId: idSchema,
  courseId: idSchema,
  period: periodSchema,
});

export const enrollmentListSchema = listSchema.extend({
  courseId: idSchema.optional(),
  studentId: idSchema.optional(),
  period: periodSchema.optional(),
});

export type EnrollmentCreate = z.infer<typeof enrollmentCreateSchema>;

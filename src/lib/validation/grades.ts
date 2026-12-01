// Grade validation: value from 0 to 10 with at most two decimal places.
import { z } from "zod";
import { idSchema, listSchema, periodSchema } from "./common";

export const gradeTypeSchema = z.enum(["MIDTERM1", "MIDTERM2", "FINAL"]);

export const gradeValueSchema = z.coerce
  .number({ message: "Enter a number" })
  .min(0, "The minimum grade is 0")
  .max(10, "The maximum grade is 10")
  .refine((v) => Math.round(v * 100) === v * 100, "At most two decimal places");

export const gradeCreateSchema = z.object({
  enrollmentId: idSchema,
  type: gradeTypeSchema,
  value: gradeValueSchema,
});

export const gradeUpdateSchema = z.object({ value: gradeValueSchema });

export const gradeListSchema = listSchema.extend({
  studentId: idSchema.optional(),
  courseId: idSchema.optional(),
  period: periodSchema.optional(),
  type: gradeTypeSchema.optional(),
});

export type GradeCreate = z.infer<typeof gradeCreateSchema>;

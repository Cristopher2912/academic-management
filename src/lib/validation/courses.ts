// Course validation.
import { z } from "zod";
import { idSchema, listSchema } from "./common";

export const courseCreateSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z]{2,4}-\d{3}$/, "Format: PW-701"),
  name: z.string().trim().min(3, "At least 3 characters").max(100),
  credits: z.coerce.number().int().min(1).max(10),
  semester: z.coerce.number().int().min(1).max(10),
  teacherId: idSchema,
  degreeProgramId: idSchema.optional(),
});

export const courseUpdateSchema = courseCreateSchema
  .partial()
  .refine((d) => Object.keys(d).length > 0, "No changes provided");

export const courseListSchema = listSchema.extend({ teacherId: idSchema.optional() });

export type CourseCreate = z.infer<typeof courseCreateSchema>;

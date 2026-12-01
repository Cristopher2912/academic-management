// User validation shared by the API and forms.
import { z } from "zod";
import { listSchema } from "./common";

export const roleSchema = z.enum(["ADMIN", "TEACHER", "STUDENT"]);

export const userCreateSchema = z.object({
  name: z.string().trim().min(3, "At least 3 characters").max(80),
  email: z.string().trim().toLowerCase().email("Invalid email address").max(120),
  password: z
    .string()
    .min(8, "At least 8 characters")
    .max(128)
    .regex(/[A-Za-z]/, "Must include letters")
    .regex(/\d/, "Must include numbers"),
  role: roleSchema,
});

export const userUpdateSchema = userCreateSchema
  .partial()
  .extend({ active: z.boolean().optional() })
  .refine((d) => Object.keys(d).length > 0, "No changes provided");

export const userListSchema = listSchema.extend({ role: roleSchema.optional() });

export type UserCreate = z.infer<typeof userCreateSchema>;
export type UserUpdate = z.infer<typeof userUpdateSchema>;

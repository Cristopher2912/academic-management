// Sign-in schema (MON-01), shared by the form and server.
import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address").max(120),
  password: z.string().min(8, "The password must have at least 8 characters").max(128),
});

export type LoginInput = z.infer<typeof loginSchema>;

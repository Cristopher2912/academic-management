// Esquema de inicio de sesión (MON-01). Se usa en el formulario y en el servidor.
import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Ingresa un correo válido").max(120),
  password: z.string().min(8, "La contraseña tiene al menos 8 caracteres").max(128),
});

export type LoginInput = z.infer<typeof loginSchema>;

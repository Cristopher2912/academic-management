// User validation – shared by the API and the forms.
import { z } from "zod";
import { listadoSchema } from "./comunes";

export const rolSchema = z.enum(["ADMIN", "DOCENTE", "ESTUDIANTE"]);

export const usuarioCrearSchema = z.object({
  nombre: z.string().trim().min(3, "At least 3 characters").max(80),
  email: z.string().trim().toLowerCase().email("Invalid email").max(120),
  password: z
    .string()
    .min(8, "At least 8 characters")
    .max(128)
    .regex(/[A-Za-z]/, "Must include letters")
    .regex(/\d/, "Must include numbers"),
  rol: rolSchema,
});

export const usuarioActualizarSchema = usuarioCrearSchema
  .partial()
  .extend({ activo: z.boolean().optional() })
  .refine((d) => Object.keys(d).length > 0, "No changes");

export const usuarioListadoSchema = listadoSchema.extend({ rol: rolSchema.optional() });

export type UsuarioCrear = z.infer<typeof usuarioCrearSchema>;
export type UsuarioActualizar = z.infer<typeof usuarioActualizarSchema>;

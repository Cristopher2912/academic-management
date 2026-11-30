// Validación de usuarios – compartida por la API y los formularios.
import { z } from "zod";
import { listadoSchema } from "./comunes";

export const rolSchema = z.enum(["ADMIN", "DOCENTE", "ESTUDIANTE"]);

export const usuarioCrearSchema = z.object({
  nombre: z.string().trim().min(3, "Mínimo 3 caracteres").max(80),
  email: z.string().trim().toLowerCase().email("Correo inválido").max(120),
  password: z
    .string()
    .min(8, "Mínimo 8 caracteres")
    .max(128)
    .regex(/[A-Za-z]/, "Debe incluir letras")
    .regex(/\d/, "Debe incluir números"),
  rol: rolSchema,
});

export const usuarioActualizarSchema = usuarioCrearSchema
  .partial()
  .extend({ activo: z.boolean().optional() })
  .refine((d) => Object.keys(d).length > 0, "No hay cambios");

export const usuarioListadoSchema = listadoSchema.extend({ rol: rolSchema.optional() });

export type UsuarioCrear = z.infer<typeof usuarioCrearSchema>;
export type UsuarioActualizar = z.infer<typeof usuarioActualizarSchema>;

// Validación de materias.
import { z } from "zod";
import { idSchema, listadoSchema } from "./comunes";

export const materiaCrearSchema = z.object({
  codigo: z.string().trim().toUpperCase().regex(/^[A-Z]{2,4}-\d{3}$/, "Formato: PW-701"),
  nombre: z.string().trim().min(3, "Mínimo 3 caracteres").max(100),
  creditos: z.coerce.number().int().min(1).max(10),
  semestre: z.coerce.number().int().min(1).max(10),
  docenteId: idSchema,
  carreraId: idSchema.optional(),
});

export const materiaActualizarSchema = materiaCrearSchema
  .partial()
  .refine((d) => Object.keys(d).length > 0, "No hay cambios");

export const materiaListadoSchema = listadoSchema.extend({ docenteId: idSchema.optional() });

export type MateriaCrear = z.infer<typeof materiaCrearSchema>;

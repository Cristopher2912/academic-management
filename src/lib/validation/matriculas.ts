// Validación de matrículas.
import { z } from "zod";
import { idSchema, listadoSchema, periodoSchema } from "./comunes";

export const matriculaCrearSchema = z.object({
  estudianteId: idSchema,
  materiaId: idSchema,
  periodo: periodoSchema,
});

export const matriculaListadoSchema = listadoSchema.extend({
  materiaId: idSchema.optional(),
  estudianteId: idSchema.optional(),
  periodo: periodoSchema.optional(),
});

export type MatriculaCrear = z.infer<typeof matriculaCrearSchema>;

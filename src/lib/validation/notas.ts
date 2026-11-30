// Validación de notas: valor entre 0 y 10 con máximo dos decimales.
import { z } from "zod";
import { idSchema, listadoSchema, periodoSchema } from "./comunes";

export const tipoNotaSchema = z.enum(["PARCIAL1", "PARCIAL2", "FINAL"]);

export const valorNotaSchema = z.coerce
  .number({ message: "Ingresa un número" })
  .min(0, "La nota mínima es 0")
  .max(10, "La nota máxima es 10")
  .refine((v) => Math.round(v * 100) === v * 100, "Máximo dos decimales");

export const notaRegistrarSchema = z.object({
  matriculaId: idSchema,
  tipo: tipoNotaSchema,
  valor: valorNotaSchema,
});

export const notaActualizarSchema = z.object({ valor: valorNotaSchema });

export const notaListadoSchema = listadoSchema.extend({
  estudianteId: idSchema.optional(),
  materiaId: idSchema.optional(),
  periodo: periodoSchema.optional(),
  tipo: tipoNotaSchema.optional(),
});

export type NotaRegistrar = z.infer<typeof notaRegistrarSchema>;

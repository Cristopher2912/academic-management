// Grade validation: value between 0 and 10 with at most two decimals.
import { z } from "zod";
import { idSchema, listadoSchema, periodoSchema } from "./comunes";

export const tipoNotaSchema = z.enum(["PARCIAL1", "PARCIAL2", "FINAL"]);

export const valorNotaSchema = z.coerce
  .number({ message: "Enter a number" })
  .min(0, "The minimum grade is 0")
  .max(10, "The maximum grade is 10")
  .refine((v) => Math.round(v * 100) === v * 100, "At most two decimals");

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

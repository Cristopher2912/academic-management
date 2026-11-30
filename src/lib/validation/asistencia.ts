// Validación de la toma de asistencia (un registro por estudiante de la materia).
import { z } from "zod";
import { idSchema } from "./comunes";

export const estadoAsistenciaSchema = z.enum(["PRESENTE", "AUSENTE", "ATRASO"]);

export const asistenciaRegistrarSchema = z.object({
  materiaId: idSchema,
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Fecha con formato AAAA-MM-DD"),
  registros: z
    .array(z.object({ matriculaId: idSchema, estado: estadoAsistenciaSchema }))
    .min(1, "Registra al menos un estudiante")
    .max(200),
});

export const asistenciaListadoSchema = z.object({
  materiaId: idSchema,
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export type AsistenciaRegistrar = z.infer<typeof asistenciaRegistrarSchema>;

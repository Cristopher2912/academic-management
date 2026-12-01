// Attendance validation (one record per student in the course).
import { z } from "zod";
import { idSchema } from "./comunes";

export const estadoAsistenciaSchema = z.enum(["PRESENTE", "AUSENTE", "ATRASO"]);

export const asistenciaRegistrarSchema = z.object({
  materiaId: idSchema,
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date in YYYY-MM-DD format"),
  registros: z
    .array(z.object({ matriculaId: idSchema, estado: estadoAsistenciaSchema }))
    .min(1, "Record at least one student")
    .max(200),
});

export const asistenciaListadoSchema = z.object({
  materiaId: idSchema,
  fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export type AsistenciaRegistrar = z.infer<typeof asistenciaRegistrarSchema>;

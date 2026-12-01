"use server";
import { idSchema } from "@/lib/validation/comunes";
import { requireAccesoEstudiante } from "@/server/authz";
import { generarAnalisis, resumenDeEstudiante, type Analisis } from "@/server/ia";
import { limitar } from "@/server/rate-limit";

export type EstadoIA = { analisis?: Analisis; fuente?: "ia" | "reglas"; error?: string };

export async function pedirAnalisis(_previo: EstadoIA, formData: FormData): Promise<EstadoIA> {
  const id = idSchema.safeParse(formData.get("estudianteId"));
  if (!id.success) return { error: "Estudiante inválido." };
  try {
    const usuario = await requireAccesoEstudiante(id.data); // misma autorización que la API (A01)
    // Límite de uso: 10 análisis por minuto por usuario (controla costo y abuso).
    if (!limitar(`ia:${usuario.id}`, 10, 60_000).permitido) return { error: "Espera un momento antes de pedir otro análisis." };
    const { fuente, ...analisis } = await generarAnalisis(await resumenDeEstudiante(id.data));
    return { analisis, fuente };
  } catch {
    return { error: "No se pudo generar el análisis." };
  }
}

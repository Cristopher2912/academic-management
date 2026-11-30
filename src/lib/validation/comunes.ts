// Esquemas comunes de validación (MON-01) – Responsable: Sarith Chamorro
import { z } from "zod";

/** Identificadores cuid generados por Prisma. */
export const idSchema = z.string().trim().min(1).max(40).regex(/^[a-z0-9]+$/i, "Identificador inválido");

/** Periodo académico con formato 2026-1 o 2026-2. */
export const periodoSchema = z.string().trim().regex(/^\d{4}-[12]$/, "El periodo debe tener el formato 2026-1");

/** Paginación y búsqueda para listados (RF-05). */
export const listadoSchema = z.object({
  q: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

/** Convierte URLSearchParams en un objeto plano (los vacíos se ignoran). */
export function parametros(url: string) {
  const entrada: Record<string, string> = {};
  new URL(url).searchParams.forEach((valor, clave) => {
    if (valor !== "") entrada[clave] = valor;
  });
  return entrada;
}

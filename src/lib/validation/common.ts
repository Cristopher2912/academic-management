// Shared validation schemas (MON-01) — Sarith Chamorro
import { z } from "zod";

/** Prisma generated cuid identifiers. */
export const idSchema = z.string().trim().min(1).max(40).regex(/^[a-z0-9]+$/i, "Invalid identifier");

/** Academic period using the format 2026-1 or 2026-2. */
export const periodSchema = z.string().trim().regex(/^\d{4}-[12]$/, "The period must use the format 2026-1");

/** Pagination and search for lists (RF-05). */
export const listSchema = z.object({
  q: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

/** Convert URLSearchParams into a plain object, ignoring empty values. */
export function queryParameters(url: string) {
  const entrada: Record<string, string> = {};
  new URL(url).searchParams.forEach((value, key) => {
    if (value !== "") entrada[key] = value;
  });
  return entrada;
}

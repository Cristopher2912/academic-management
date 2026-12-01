/**
 * Cliente de Prisma (único para toda la app) – Responsable: Sarith Chamorro
 *
 * En desarrollo, Next.js recarga los módulos en cada cambio. Si creáramos un
 * PrismaClient nuevo cada vez, se agotarían las conexiones a PostgreSQL.
 * Por eso se guarda una sola instancia en globalThis (patrón singleton).
 *
 * Importante: este archivo solo debe importarse desde código del servidor
 * (Server Components, Route Handlers, Server Actions), nunca desde "use client".
 */
import { PrismaClient } from "@prisma/client";

const globalParaPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db =
  globalParaPrisma.prisma ??
  new PrismaClient({
    // En desarrollo se muestran advertencias y errores; en producción solo errores.
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalParaPrisma.prisma = db;

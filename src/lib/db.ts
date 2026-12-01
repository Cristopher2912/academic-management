/**
 * Shared Prisma client — Sarith Chamorro.
 * Development reloads reuse a globalThis singleton to avoid exhausting PostgreSQL connections.
 * Import only from server components, route handlers, and server actions; never from use client modules.
 */
import { PrismaClient } from "@prisma/client";

const globalParaPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db =
  globalParaPrisma.prisma ??
  new PrismaClient({
    // Log warnings and errors in development; only errors in production.
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalParaPrisma.prisma = db;

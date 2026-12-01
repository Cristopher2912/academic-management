/**
 * Prisma client (a single one for the whole app) – Owner: Sarith Chamorro
 *
 * In development, Next.js reloads modules on every change. If we created a new
 * PrismaClient each time, the PostgreSQL connections would run out.
 * That is why a single instance is kept on globalThis (singleton pattern).
 *
 * Important: this file must only be imported from server code
 * (Server Components, Route Handlers, Server Actions), never from "use client".
 */
import { PrismaClient } from "@prisma/client";

const globalParaPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const db =
  globalParaPrisma.prisma ??
  new PrismaClient({
    // Development shows warnings and errors; production shows errors only.
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalParaPrisma.prisma = db;

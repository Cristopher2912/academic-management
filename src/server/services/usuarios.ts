// Public user selection: passwordHash NEVER leaves the database (MON-05).
import type { Prisma } from "@prisma/client";

export const seleccionUsuario = {
  id: true,
  nombre: true,
  email: true,
  rol: true,
  activo: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

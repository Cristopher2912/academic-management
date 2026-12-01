// Public user selection: passwordHash never leaves the database (MON-05).
import type { Prisma } from "@prisma/client";

export const userSelection = {
  id: true,
  name: true,
  email: true,
  role: true,
  active: true,
  createdAt: true,
} satisfies Prisma.UserSelect;

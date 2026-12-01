/**
 * Authentication with Auth.js v5 — Kevin Tenorio (RF-01, MON-02).
 * Credentials are validated with Zod; passwords are compared with bcrypt hashes.
 * A single error message prevents email enumeration.
 */
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { authConfig } from "./auth.config";
import { db } from "@/lib/db";
import { loginSchema } from "@/lib/validation/auth";
import { checkRateLimit, ipFromHeaders, applyRateLimit } from "@/server/rate-limit";

// Dummy hash: compare against it even when the email does not exist,
// so response timing cannot reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync("nonexistent-user", 10);

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        // Also applies to the Auth.js HTTP callback, in addition to the form.
        const key = `login:${ipFromHeaders(request.headers)}`;
        if (checkRateLimit(key, 5).blocked) return null;
        const data = loginSchema.safeParse(credentials);
        if (!data.success) {
          applyRateLimit(key, 5, 60_000);
          return null;
        }

        const user = await db.user.findUnique({ where: { email: data.data.email } });
        const matches = await bcrypt.compare(data.data.password, user?.passwordHash ?? DUMMY_HASH);
        if (!user || !matches || !user.active) {
          applyRateLimit(key, 5, 60_000);
          return null;
        }

        return { id: user.id, name: user.name, email: user.email, role: user.role };
      },
    }),
  ],
});

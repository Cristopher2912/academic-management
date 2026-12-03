/**
 * Authentication with Auth.js v5 – Owner: Kevin Tenorio (RF-01, MON-02)
 *
 * - Credentials (email + password) validated with Zod.
 * - Passwords compared with bcrypt; only the hash exists in the DB.
 * - Single generic error message: does not reveal whether the email exists.
 */
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { authConfig } from "./auth.config";
import { db } from "@/lib/db";
import { loginSchema } from "@/lib/validation/auth";
import { checkRateLimit, ipFromHeaders, rateLimit } from "@/server/rate-limit";

// Dummy hash: if the email does not exist, compare against it anyway
// so response timing stays constant and existing emails cannot be enumerated.
const DUMMY_HASH = bcrypt.hashSync("nonexistent-user", 10);

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, req) {
        const ip = req?.headers ? ipFromHeaders(req.headers) : "local";
        const key = `login:${ip}`;
        if (checkRateLimit(key, 5).blocked) return null;

        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          rateLimit(key, 5, 60_000);
          return null;
        }

        const user = await db.user.findUnique({ where: { email: parsed.data.email } });
        const matches = await bcrypt.compare(parsed.data.password, user?.passwordHash ?? DUMMY_HASH);
        if (!user || !matches || !user.active) {
          rateLimit(key, 5, 60_000);
          return null;
        }

        return { id: user.id, name: user.name, email: user.email, role: user.role };
      },
    }),
  ],
});
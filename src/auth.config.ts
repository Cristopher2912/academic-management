/**
 * Shared Auth.js configuration for proxy.ts and auth.ts – Owner: Kevin Tenorio
 *
 * The database is NOT imported here: this config is also used by proxy
 * (formerly "middleware"), which runs before every request.
 */
import type { NextAuthConfig } from "next-auth";
import type { Role } from "@prisma/client";

// Protected paths and allowed roles (RF-02, MON-03). Unlisted paths are public.
const rules: { prefix: string; roles: Role[] }[] = [
  { prefix: "/admin", roles: ["ADMIN"] },
  { prefix: "/teacher", roles: ["TEACHER"] },
  { prefix: "/student", roles: ["STUDENT"] },
  { prefix: "/dashboard", roles: ["ADMIN", "TEACHER", "STUDENT"] },
];

export const authConfig = {
  pages: { signIn: "/login" },
  // Encrypted JWT session in an HttpOnly, Secure (HTTPS), SameSite=Lax cookie.
  // Expires after one hour (MON-02). Each sign-in issues a new token.
  session: { strategy: "jwt", maxAge: 60 * 60 },
  callbacks: {
    // Runs in the proxy to determine whether the request may proceed.
    authorized({ auth, request: { nextUrl } }) {
      const rule = rules.find((r) => nextUrl.pathname === r.prefix || nextUrl.pathname.startsWith(`${r.prefix}/`));
      if (!rule) return true; // public route
      const user = auth?.user;
      if (!user) return false; // no session -> Auth.js redirects to /login
      if (!rule.roles.includes(user.role)) {
        // Signed in without permission: deny access and redirect to the dashboard.
        return Response.redirect(new URL("/dashboard?denied=1", nextUrl));
      }
      return true;
    },
    // Store the user ID and role in the token on sign-in.
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    // Expose the user ID and role in the session used by components and the API.
    session({ session, token }) {
      if (typeof token.id === "string") session.user.id = token.id;
      if (token.role === "ADMIN" || token.role === "TEACHER" || token.role === "STUDENT") {
        session.user.role = token.role;
      }
      return session;
    },
  },
  providers: [], // the credentials provider is added in auth.ts (requires the database)
} satisfies NextAuthConfig;

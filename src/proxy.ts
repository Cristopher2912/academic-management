/**
 * Proxy (in Next.js 16 replaces middleware.ts) – Owner: Kevin Tenorio
 * Runs before every request matching the configured paths and applies the
 * "authorized" callback from auth.config.ts: no session → /login; wrong role → /dashboard.
 *
 * This is the FIRST line of defense. The API re-verifies permissions on the server
 * (src/server/authz.ts), because page-level protection alone is never trusted.
 */
import NextAuth from "next-auth";
import type { NextFetchEvent, NextRequest } from "next/server";
import { authConfig } from "./auth.config";

const { auth } = NextAuth(authConfig);

// auth(callback) returns the session verifier; role rules are defined in auth.config.ts.
const protectRoutes = auth(() => undefined);

// Next.js 16 requires an explicitly declared function named "proxy".
export async function proxy(request: NextRequest, event: NextFetchEvent) {
  return protectRoutes(request, event as never);
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/teacher/:path*", "/student/:path*"],
};

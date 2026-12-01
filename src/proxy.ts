/**
 * Next.js 16 request proxy — Kevin Tenorio.
 * Applies the authorized callback before matched routes: signed out → /login; unauthorized role → /dashboard.
 * The API independently verifies permissions in src/server/authz.ts.
 */
import NextAuth from "next-auth";
import type { NextFetchEvent, NextRequest } from "next/server";
import { authConfig } from "./auth.config";

const { auth } = NextAuth(authConfig);

// auth(callback) returns the session checker; role rules live in auth.config.ts.
const protectRoutes = auth(() => undefined);

// Next.js 16 requires an explicitly declared function named proxy.
export async function proxy(request: NextRequest, event: NextFetchEvent) {
  return protectRoutes(request, event as never);
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/teacher/:path*", "/student/:path*"],
};

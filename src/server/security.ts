/**
 * Browser and API security – Owner: Kevin Tenorio (MON-07)
 *
 * CSRF: session cookies use SameSite=Lax and, in addition, every state-changing
 * request (POST, PUT, PATCH, DELETE) must come from an allowed origin.
 * CORS: the private API only responds to origins listed in ALLOWED_ORIGINS.
 */
import { HttpError } from "@/lib/errors";

export function allowedOrigins(): string[] {
  return (process.env.ALLOWED_ORIGINS ?? "http://localhost:3000")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
}

/** Throws 403 if a state-changing request arrives from a disallowed origin. */
export function verifyOrigin(req: Request) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return;
  const origin = req.headers.get("origin");
  // No Origin header: not a browser request (e.g., a script or test). The session
  // is still required, so there is no CSRF risk.
  if (!origin) return;
  if (!allowedOrigins().includes(origin)) {
    throw new HttpError(403, "Origin not allowed.");
  }
}

/** CORS headers for the private API (known origins only, with credentials). */
export function corsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin");
  if (!origin || !allowedOrigins().includes(origin)) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

/** Headers for the public read-only API (Jamstack module): without credentials. */
export const publicCorsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,OPTIONS",
};

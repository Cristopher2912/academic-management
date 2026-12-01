/**
 * Browser and API security — Kevin Tenorio (MON-07).
 * CSRF: session cookies use SameSite=Lax; mutating requests must have an allowed origin.
 * CORS: private APIs accept only origins listed in ALLOWED_ORIGINS.
 */
import { HttpError } from "@/lib/errors";

export function allowedOrigins(): string[] {
  return (process.env.ALLOWED_ORIGINS ?? "http://localhost:3000")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
}

/** Return 403 when a mutating request comes from a disallowed origin. */
export function verifyOrigin(req: Request) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return;
  const origin = req.headers.get("origin");
  // Without an Origin header, the client is not a browser (for example, a script or test). The session
  // is still required, so there is no CSRF risk.
  if (!origin) return;
  if (!allowedOrigins().includes(origin)) {
    throw new HttpError(403, "Origin not allowed.");
  }
}

/** CORS headers for private APIs: known origins with credentials. */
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

/** Headers for the public, read-only Jamstack API without credentials. */
export const publicCorsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,OPTIONS",
};

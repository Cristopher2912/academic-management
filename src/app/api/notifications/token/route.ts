/**
 * GET /api/notifications/token issues a signed token valid for five minutes.
 * The session cookie is not sent to the WebSocket server on its separate port or domain.
 */
import { SignJWT } from "jose";
import { withErrorHandling } from "@/lib/errors";
import { requireUser } from "@/server/authz";
import { json } from "@/server/http";

export const GET = withErrorHandling(async (req: Request) => {
  const user = await requireUser();
  const secret = new TextEncoder().encode(process.env.WS_TOKEN_SECRET);
  const token = await new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(secret);
  return json(req, { token, url: process.env.NEXT_PUBLIC_WS_URL });
});

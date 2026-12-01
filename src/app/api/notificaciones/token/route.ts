/**
 * GET /api/notificaciones/token
 * Returns a signed 5-minute token to open the WebSocket connection.
 * The session cookie does not reach the ws-server (different port/domain), so this token is used instead.
 */
import { SignJWT } from "jose";
import { conManejoDeErrores } from "@/lib/errors";
import { requireUser } from "@/server/authz";
import { json } from "@/server/http";

export const GET = conManejoDeErrores(async (req: Request) => {
  const usuario = await requireUser();
  const secreto = new TextEncoder().encode(process.env.WS_TOKEN_SECRET);
  const token = await new SignJWT({ rol: usuario.rol })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(usuario.id)
    .setIssuedAt()
    .setExpirationTime("5m")
    .sign(secreto);
  return json(req, { token, url: process.env.NEXT_PUBLIC_WS_URL });
});

/**
 * GET /api/notificaciones/token
 * Entrega un token firmado de 5 minutos para abrir la conexión WebSocket.
 * La cookie de sesión no viaja al ws-server (otro puerto/dominio), por eso se usa este token.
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

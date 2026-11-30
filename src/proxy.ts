/**
 * Proxy (en Next.js 16 reemplaza a middleware.ts) – Responsable: Kevin Tenorio
 * Se ejecuta antes de cada petición a las rutas del matcher y aplica el callback
 * "authorized" de auth.config.ts: sin sesión → /login; sin rol → /dashboard.
 *
 * Esto es la PRIMERA barrera. La API vuelve a verificar permisos en el servidor
 * (src/server/authz.ts), porque nunca se confía solo en la protección de páginas.
 */
import NextAuth from "next-auth";
import type { NextFetchEvent, NextRequest } from "next/server";
import { authConfig } from "./auth.config";

const { auth } = NextAuth(authConfig);

// auth(callback) devuelve el verificador de sesión; las reglas por rol están en auth.config.ts.
const protegerRutas = auth(() => undefined);

// Next.js 16 exige una función llamada "proxy" declarada explícitamente.
export async function proxy(request: NextRequest, evento: NextFetchEvent) {
  return protegerRutas(request, evento as never);
}

export const config = {
  matcher: ["/dashboard/:path*", "/admin/:path*", "/docente/:path*", "/estudiante/:path*"],
};

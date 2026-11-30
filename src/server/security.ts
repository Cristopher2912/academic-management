/**
 * Seguridad de navegador y API – Responsable: Kevin Tenorio (MON-07)
 *
 * CSRF: las cookies de sesión son SameSite=Lax y, además, toda petición que modifica
 * datos (POST, PUT, PATCH, DELETE) debe venir de un origen permitido.
 * CORS: la API privada solo responde a los orígenes de ALLOWED_ORIGINS.
 */
import { HttpError } from "@/lib/errors";

export function origenesPermitidos(): string[] {
  return (process.env.ALLOWED_ORIGINS ?? "http://localhost:3000")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);
}

/** Lanza 403 si una petición que modifica datos llega desde un origen no permitido. */
export function verificarOrigen(req: Request) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return;
  const origen = req.headers.get("origin");
  // Sin cabecera Origin: no es un navegador (por ejemplo, un script o una prueba). La sesión
  // sigue siendo obligatoria, así que no existe riesgo de CSRF.
  if (!origen) return;
  if (!origenesPermitidos().includes(origen)) {
    throw new HttpError(403, "Origen no permitido.");
  }
}

/** Cabeceras CORS para la API privada (solo orígenes conocidos, con credenciales). */
export function cabecerasCors(req: Request): Record<string, string> {
  const origen = req.headers.get("origin");
  if (!origen || !origenesPermitidos().includes(origen)) return {};
  return {
    "Access-Control-Allow-Origin": origen,
    "Access-Control-Allow-Credentials": "true",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

/** Cabeceras para la API pública de solo lectura (módulo Jamstack): sin credenciales. */
export const cabecerasCorsPublicas = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,OPTIONS",
};

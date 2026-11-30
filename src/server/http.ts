/**
 * Utilidades de la API REST – Responsable: Sarith Chamorro
 */
import { cabecerasCors } from "@/server/security";

/** Datos privados: nunca se guardan en caché compartida (OWASP A01/A04, MON-05). */
export const SIN_CACHE = { "Cache-Control": "private, no-store" };

/** Respuesta JSON privada con CORS restringido. */
export function json(req: Request, datos: unknown, status = 200) {
  return Response.json(datos, { status, headers: { ...SIN_CACHE, ...cabecerasCors(req) } });
}

/** Lee y parsea el cuerpo JSON (un JSON inválido termina en 400 por respuestaDeError). */
export async function leerJson(req: Request): Promise<unknown> {
  const texto = await req.text();
  if (texto.length > 100_000) throw new SyntaxError("Cuerpo demasiado grande");
  return JSON.parse(texto);
}

/** Calcula skip/take y los metadatos de paginación (RF-05). */
export function paginar(page: number, pageSize: number) {
  return { skip: (page - 1) * pageSize, take: pageSize };
}

export function metaPaginacion(total: number, page: number, pageSize: number) {
  return { total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

/** Respuesta a la petición previa (preflight) de CORS. */
export function opciones(req: Request) {
  return new Response(null, { status: 204, headers: cabecerasCors(req) });
}

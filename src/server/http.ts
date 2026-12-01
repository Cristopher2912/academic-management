/**
 * REST API utilities – Owner: Sarith Chamorro
 */
import { cabecerasCors } from "@/server/security";

/** Private data: never stored in a shared cache (OWASP A01/A04, MON-05). */
export const SIN_CACHE = { "Cache-Control": "private, no-store" };

/** Private JSON response with restricted CORS. */
export function json(req: Request, datos: unknown, status = 200) {
  return Response.json(datos, { status, headers: { ...SIN_CACHE, ...cabecerasCors(req) } });
}

/** Reads and parses the JSON body (invalid JSON ends as a 400 through respuestaDeError). */
export async function leerJson(req: Request): Promise<unknown> {
  const texto = await req.text();
  if (texto.length > 100_000) throw new SyntaxError("Request body too large");
  return JSON.parse(texto);
}

/** Computes skip/take and the pagination metadata (RF-05). */
export function paginar(page: number, pageSize: number) {
  return { skip: (page - 1) * pageSize, take: pageSize };
}

export function metaPaginacion(total: number, page: number, pageSize: number) {
  return { total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

/** Response to the CORS preflight request. */
export function opciones(req: Request) {
  return new Response(null, { status: 204, headers: cabecerasCors(req) });
}

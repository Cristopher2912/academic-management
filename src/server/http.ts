/**
 * REST API utilities — Sarith Chamorro.
 */
import { corsHeaders } from "@/server/security";

/** Private data must never enter shared caches (OWASP A01/A04, MON-05). */
export const NO_CACHE = { "Cache-Control": "private, no-store" };

/** Private JSON response with restricted CORS. */
export function json(req: Request, data: unknown, status = 200) {
  return Response.json(data, { status, headers: { ...NO_CACHE, ...corsHeaders(req) } });
}

/** Read and parse the JSON body; errorResponse returns 400 for invalid JSON. */
export async function readJson(req: Request): Promise<unknown> {
  const text = await req.text();
  if (text.length > 100_000) throw new SyntaxError("Request body too large");
  return JSON.parse(text);
}

/** Calculate skip/take and pagination metadata (RF-05). */
export function paginate(page: number, pageSize: number) {
  return { skip: (page - 1) * pageSize, take: pageSize };
}

export function paginationMeta(total: number, page: number, pageSize: number) {
  return { total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

/** CORS preflight response. */
export function options(req: Request) {
  return new Response(null, { status: 204, headers: corsHeaders(req) });
}

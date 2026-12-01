/**
 * Límite de peticiones en memoria – Responsable: Kevin Tenorio (MON-02, OWASP A07)
 *
 * Ventana fija: máximo N intentos por clave (por ejemplo "login:IP") en X milisegundos.
 * Limitación documentada: en memoria funciona por instancia del servidor; en producción
 * con varias instancias se usaría Redis (por ejemplo Upstash) con la misma interfaz.
 */
type Registro = { conteo: number; reinicio: number };
const registros = new Map<string, Registro>();

export function limitar(clave: string, maximo: number, ventanaMs: number) {
  const ahora = Date.now();
  const actual = registros.get(clave);

  if (!actual || actual.reinicio <= ahora) {
    registros.set(clave, { conteo: 1, reinicio: ahora + ventanaMs });
    return { permitido: true, restantes: maximo - 1, reintentarEn: 0 };
  }
  actual.conteo += 1;
  const permitido = actual.conteo <= maximo;
  return {
    permitido,
    restantes: Math.max(0, maximo - actual.conteo),
    reintentarEn: permitido ? 0 : Math.ceil((actual.reinicio - ahora) / 1000),
  };
}

/** Consulta si una clave está bloqueada SIN sumar un intento (para contar solo los fallos del login). */
export function consultarLimite(clave: string, maximo: number) {
  const ahora = Date.now();
  const actual = registros.get(clave);
  if (!actual || actual.reinicio <= ahora) return { bloqueado: false, reintentarEn: 0 };
  return { bloqueado: actual.conteo >= maximo, reintentarEn: Math.ceil((actual.reinicio - ahora) / 1000) };
}

/** Obtiene la IP del cliente desde las cabeceras del proxy/CDN. */
export function ipDeCabeceras(h: Headers) {
  return h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "local";
}

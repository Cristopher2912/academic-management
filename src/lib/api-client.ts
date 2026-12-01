/**
 * Cliente HTTP para el navegador – Milisen Narváez
 * Lo usan TanStack Query y los formularios. Convierte las respuestas de error de la API
 * en un ErrorApi con mensaje legible (RF-10: errores de red y de servicio).
 */
export class ErrorApi extends Error {
  constructor(
    public status: number,
    mensaje: string,
    public campos?: { campo: string; mensaje: string }[],
  ) {
    super(mensaje);
  }
}

export async function api<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  let respuesta: Response;
  try {
    respuesta = await fetch(ruta, {
      ...opciones,
      credentials: "same-origin",
      headers: { "Content-Type": "application/json", ...opciones.headers },
    });
  } catch {
    throw new ErrorApi(0, "Sin conexión. Revisa tu internet e inténtalo de nuevo.");
  }
  if (respuesta.status === 204) return undefined as T;
  const datos = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    const mensajes: Record<number, string> = {
      401: "Tu sesión expiró. Vuelve a iniciar sesión.",
      403: "No tienes permiso para realizar esta acción.",
      429: "Demasiadas solicitudes. Espera un momento.",
    };
    throw new ErrorApi(respuesta.status, datos.error ?? mensajes[respuesta.status] ?? "Ocurrió un error.", datos.campos);
  }
  return datos as T;
}

export const enviarJson = <T>(ruta: string, metodo: "POST" | "PATCH" | "DELETE", cuerpo?: unknown) =>
  api<T>(ruta, { method: metodo, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) });

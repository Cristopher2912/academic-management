/**
 * Cliente WebSocket para el navegador – Responsable: Sarith Chamorro
 *
 * Uso (en un Client Component):
 *   useEffect(() => conectarNotificaciones((n) => toast(n.titulo), setEstado), []);
 *
 * - Pide un token a /api/notificaciones/token y abre la conexión.
 * - Si se corta, reconecta con espera exponencial: 1 s, 2 s, 4 s ... máximo 30 s.
 * - Tras 5 fallos seguidos informa estado "sin-conexion": el componente puede
 *   pasar a consultar /api/notificaciones cada 30 s (polling como respaldo).
 * - Devuelve una función para cerrar la conexión (limpieza del useEffect).
 */
import type { EventoNotificacion } from "@/server/notificar";

export type EstadoConexion = "conectando" | "conectado" | "reconectando" | "sin-conexion";

export function conectarNotificaciones(
  alRecibir: (notificacion: EventoNotificacion) => void,
  alCambiarEstado?: (estado: EstadoConexion) => void,
): () => void {
  let ws: WebSocket | null = null;
  let intentos = 0;
  let cerradoManualmente = false;
  let temporizador: ReturnType<typeof setTimeout> | undefined;

  async function conectar() {
    alCambiarEstado?.(intentos === 0 ? "conectando" : "reconectando");
    try {
      const respuesta = await fetch("/api/notificaciones/token", { credentials: "same-origin" });
      if (!respuesta.ok) throw new Error(`token ${respuesta.status}`);
      const { token, url } = (await respuesta.json()) as { token: string; url: string };
      if (cerradoManualmente) return;

      ws = new WebSocket(`${url}?token=${encodeURIComponent(token)}`);
      ws.onopen = () => {
        intentos = 0;
        alCambiarEstado?.("conectado");
      };
      ws.onmessage = (e) => {
        try {
          const mensaje = JSON.parse(String(e.data)) as { tipo: string; datos: EventoNotificacion };
          if (mensaje.tipo === "notificacion") alRecibir(mensaje.datos);
        } catch {
          /* mensaje con formato inesperado: se ignora */
        }
      };
      ws.onclose = () => programarReconexion();
    } catch {
      programarReconexion();
    }
  }

  function programarReconexion() {
    if (cerradoManualmente) return;
    intentos++;
    if (intentos >= 5) alCambiarEstado?.("sin-conexion");
    const espera = Math.min(30_000, 1000 * 2 ** (intentos - 1));
    temporizador = setTimeout(conectar, espera);
  }

  void conectar();

  return () => {
    cerradoManualmente = true;
    clearTimeout(temporizador);
    ws?.close();
  };
}

/**
 * Browser WebSocket client — Sarith Chamorro.
 * Requests /api/notifications/token and reconnects with exponential backoff from 1 to 30 seconds.
 * After five consecutive failures, stays offline until a socket opens so polling can continue.
 * Returns a cleanup function for useEffect.
 */
import type { NotificationEvent } from "@/server/notify";

export type ConnectionState = "connecting" | "connected" | "reconnecting" | "offline";

export function connectNotifications(
  onReceive: (notification: NotificationEvent) => void,
  onConnectionChange?: (state: ConnectionState) => void,
): () => void {
  let ws: WebSocket | null = null;
  let attempts = 0;
  let manuallyClosed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;

  async function connect() {
    // Keep fallback polling active during further retries; only onopen restores connected state.
    if (attempts < 5) onConnectionChange?.(attempts === 0 ? "connecting" : "reconnecting");
    try {
      const response = await fetch("/api/notifications/token", { credentials: "same-origin" });
      if (!response.ok) throw new Error(`token ${response.status}`);
      const { token, url } = (await response.json()) as { token: string; url: string };
      if (manuallyClosed) return;

      ws = new WebSocket(`${url}?token=${encodeURIComponent(token)}`);
      ws.onopen = () => {
        attempts = 0;
        onConnectionChange?.("connected");
      };
      ws.onmessage = (e) => {
        try {
          const message = JSON.parse(String(e.data)) as { type: string; data: NotificationEvent };
          if (message.type === "notification") onReceive(message.data);
        } catch {
          /* ignore unexpected message formats */
        }
      };
      ws.onclose = () => scheduleReconnect();
    } catch {
      scheduleReconnect();
    }
  }

  function scheduleReconnect() {
    if (manuallyClosed) return;
    attempts++;
    if (attempts >= 5) onConnectionChange?.("offline");
    const delay = Math.min(30_000, 1000 * 2 ** (attempts - 1));
    timer = setTimeout(connect, delay);
  }

  void connect();

  return () => {
    manuallyClosed = true;
    clearTimeout(timer);
    ws?.close();
  };
}

/**
 * Servidor WebSocket de notificaciones en tiempo real – Responsable: Sarith Chamorro
 * Uso: npm run ws:dev   (puerto WS_PORT, por defecto 8080)
 *
 * Es un proceso separado de Next.js porque las funciones serverless (Vercel) no mantienen
 * conexiones abiertas. Funcionamiento:
 * 1. El navegador pide un token a /api/notificaciones/token (requiere sesión).
 * 2. Abre ws://servidor?token=... ; en el HANDSHAKE se verifica el token y el origen (Origin).
 * 3. La API de Next.js llama a POST /publicar (con un secreto interno) cuando se publica una nota.
 * 4. El servidor envía el mensaje solo a las conexiones de ese usuario.
 * Ping/pong cada 30 s detecta conexiones muertas.
 */
import http from "node:http";
import crypto from "node:crypto";
import { WebSocketServer, WebSocket } from "ws";
import { jwtVerify } from "jose";

try {
  process.loadEnvFile(); // carga .env (Node 20.12+)
} catch {
  /* en producción las variables vienen del entorno */
}

const PUERTO = Number(process.env.PORT ?? process.env.WS_PORT ?? 8080);
const SECRETO_TOKEN = new TextEncoder().encode(process.env.WS_TOKEN_SECRET ?? "");
const SECRETO_INTERNO = process.env.WS_INTERNAL_SECRET ?? "";
const ORIGENES = (process.env.ALLOWED_ORIGINS ?? "http://localhost:3000").split(",").map((o) => o.trim());

if (!process.env.WS_TOKEN_SECRET || !SECRETO_INTERNO) {
  console.error("Faltan WS_TOKEN_SECRET o WS_INTERNAL_SECRET en .env");
  process.exit(1);
}

type Conexion = WebSocket & { vivo?: boolean };
const conexionesPorUsuario = new Map<string, Set<Conexion>>();

function enviarAUsuario(usuarioId: string, mensaje: unknown) {
  const conexiones = conexionesPorUsuario.get(usuarioId);
  if (!conexiones) return 0;
  const texto = JSON.stringify(mensaje);
  let enviados = 0;
  for (const ws of conexiones) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(texto);
      enviados++;
    }
  }
  return enviados;
}

function secretoCorrecto(recibido: string) {
  const a = Buffer.from(recibido);
  const b = Buffer.from(SECRETO_INTERNO);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// ---------- HTTP: endpoint interno /publicar y /salud ----------
const servidor = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/salud") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, usuariosConectados: conexionesPorUsuario.size }));
    return;
  }

  if (req.method === "POST" && req.url === "/publicar") {
    if (!secretoCorrecto(String(req.headers["x-internal-secret"] ?? ""))) {
      res.writeHead(401).end();
      return;
    }
    let cuerpo = "";
    req.on("data", (parte: Buffer) => {
      cuerpo += parte;
      if (cuerpo.length > 10_000) req.destroy(); // límite de tamaño
    });
    req.on("end", () => {
      try {
        const { usuarioId, evento } = JSON.parse(cuerpo) as { usuarioId: string; evento: unknown };
        const enviados = enviarAUsuario(usuarioId, { tipo: "notificacion", datos: evento });
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ enviados }));
      } catch {
        res.writeHead(400).end();
      }
    });
    return;
  }

  res.writeHead(404).end();
});

// ---------- WebSocket ----------
const wss = new WebSocketServer({ noServer: true, maxPayload: 4 * 1024 }); // mensajes de máximo 4 KB

servidor.on("upgrade", async (req, socket, head) => {
  const rechazar = (codigo: number, texto: string) => {
    socket.write(`HTTP/1.1 ${codigo} ${texto}\r\n\r\n`);
    socket.destroy();
  };

  // 1. Origen permitido (evita que otro sitio abra conexiones con el navegador del usuario).
  const origen = req.headers.origin;
  if (origen && !ORIGENES.includes(origen)) return rechazar(403, "Forbidden");

  // 2. Token firmado y vigente.
  const token = new URL(req.url ?? "/", "http://localhost").searchParams.get("token");
  if (!token) return rechazar(401, "Unauthorized");
  try {
    const { payload } = await jwtVerify(token, SECRETO_TOKEN, { algorithms: ["HS256"] });
    const usuarioId = payload.sub;
    if (!usuarioId) return rechazar(401, "Unauthorized");
    wss.handleUpgrade(req, socket, head, (ws) => alConectar(ws as Conexion, usuarioId));
  } catch {
    rechazar(401, "Unauthorized");
  }
});

function alConectar(ws: Conexion, usuarioId: string) {
  ws.vivo = true;
  const conexiones = conexionesPorUsuario.get(usuarioId) ?? new Set<Conexion>();
  conexiones.add(ws);
  conexionesPorUsuario.set(usuarioId, conexiones);
  console.log(`[ws] conectado ${usuarioId} (${conexiones.size} pestaña/s)`);

  ws.send(JSON.stringify({ tipo: "bienvenida", datos: { conectadoEn: new Date().toISOString() } }));

  ws.on("pong", () => (ws.vivo = true));
  // El cliente no necesita enviar datos; cualquier mensaje se ignora (no se confía en él).
  ws.on("message", () => undefined);
  ws.on("close", () => {
    conexiones.delete(ws);
    if (conexiones.size === 0) conexionesPorUsuario.delete(usuarioId);
    console.log(`[ws] desconectado ${usuarioId}`);
  });
}

// Latido: si una conexión no responde al ping en 30 s, se cierra.
const latido = setInterval(() => {
  for (const ws of wss.clients as Set<Conexion>) {
    if (!ws.vivo) {
      ws.terminate();
      continue;
    }
    ws.vivo = false;
    ws.ping();
  }
}, 30_000);
wss.on("close", () => clearInterval(latido));

servidor.listen(PUERTO, () => console.log(`[ws] servidor WebSocket en ws://localhost:${PUERTO}`));

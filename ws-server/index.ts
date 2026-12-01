/**
 * Real-time notification WebSocket server – Owner: Sarith Chamorro
 * Usage: npm run ws:dev   (port WS_PORT, 8080 by default)
 *
 * It is a separate process from Next.js because serverless functions (Vercel) cannot keep
 * connections open. How it works:
 * 1. The browser requests a token from /api/notificaciones/token (requires a session).
 * 2. It opens ws://server?token=... ; the token and the Origin are verified during the HANDSHAKE.
 * 3. The Next.js API calls POST /publicar (with an internal secret) when a grade is published.
 * 4. The server sends the message only to that user's connections.
 * Ping/pong every 30 s detects dead connections.
 */
import http from "node:http";
import crypto from "node:crypto";
import { WebSocketServer, WebSocket } from "ws";
import { jwtVerify } from "jose";

try {
  process.loadEnvFile(); // loads .env (Node 20.12+)
} catch {
  /* in production the variables come from the environment */
}

const PUERTO = Number(process.env.PORT ?? process.env.WS_PORT ?? 8080);
const SECRETO_TOKEN = new TextEncoder().encode(process.env.WS_TOKEN_SECRET ?? "");
const SECRETO_INTERNO = process.env.WS_INTERNAL_SECRET ?? "";
const ORIGENES = (process.env.ALLOWED_ORIGINS ?? "http://localhost:3000").split(",").map((o) => o.trim());

if (!process.env.WS_TOKEN_SECRET || !SECRETO_INTERNO) {
  console.error("WS_TOKEN_SECRET or WS_INTERNAL_SECRET is missing in .env");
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

// ---------- HTTP: internal /publicar and /salud endpoints ----------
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
      if (cuerpo.length > 10_000) req.destroy(); // size limit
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
const wss = new WebSocketServer({ noServer: true, maxPayload: 4 * 1024 }); // messages of at most 4 KB

servidor.on("upgrade", async (req, socket, head) => {
  const rechazar = (codigo: number, texto: string) => {
    socket.write(`HTTP/1.1 ${codigo} ${texto}\r\n\r\n`);
    socket.destroy();
  };

  // 1. Allowed origin (prevents another site from opening connections with the user's browser).
  const origen = req.headers.origin;
  if (origen && !ORIGENES.includes(origen)) return rechazar(403, "Forbidden");

  // 2. Signed, unexpired token.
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
  console.log(`[ws] connected ${usuarioId} (${conexiones.size} tab(s))`);

  ws.send(JSON.stringify({ tipo: "bienvenida", datos: { conectadoEn: new Date().toISOString() } }));

  ws.on("pong", () => (ws.vivo = true));
  // The client does not need to send data; any message is ignored (it is not trusted).
  ws.on("message", () => undefined);
  ws.on("close", () => {
    conexiones.delete(ws);
    if (conexiones.size === 0) conexionesPorUsuario.delete(usuarioId);
    console.log(`[ws] disconnected ${usuarioId}`);
  });
}

// Heartbeat: if a connection does not answer the ping within 30 s, it is closed.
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

servidor.listen(PUERTO, () => console.log(`[ws] WebSocket server at ws://localhost:${PUERTO}`));

/**
 * Real-time notification WebSocket server — Sarith Chamorro.
 * Usage: npm run ws:dev (WS_PORT defaults to 8080).
 * Runs separately from Next.js because serverless functions cannot maintain open connections.
 * The browser requests /api/notifications/token; the handshake validates its token and Origin.
 * Next.js calls POST /publish with an internal secret after grade publication.
 * Messages reach only that user; ping/pong every 30 seconds detects dead connections.
 */
import http from "node:http";
import crypto from "node:crypto";
import { WebSocketServer, WebSocket } from "ws";
import { jwtVerify } from "jose";

try {
  process.loadEnvFile(); // load .env (Node 20.12+)
} catch {
  /* production variables come from the environment */
}

const PORT = Number(process.env.PORT ?? process.env.WS_PORT ?? 8080);
const TOKEN_SECRET = new TextEncoder().encode(process.env.WS_TOKEN_SECRET ?? "");
const INTERNAL_SECRET = process.env.WS_INTERNAL_SECRET ?? "";
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS ?? "http://localhost:3000").split(",").map((o) => o.trim());

if (!process.env.WS_TOKEN_SECRET || !INTERNAL_SECRET) {
  console.error("WS_TOKEN_SECRET or WS_INTERNAL_SECRET is missing from .env");
  process.exit(1);
}

type Connection = WebSocket & { alive?: boolean };
const connectionsByUser = new Map<string, Set<Connection>>();

function sendToUser(userId: string, message: unknown) {
  const connections = connectionsByUser.get(userId);
  if (!connections) return 0;
  const text = JSON.stringify(message);
  let sent = 0;
  for (const ws of connections) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(text);
      sent++;
    }
  }
  return sent;
}

function isSecretValid(received: string) {
  const a = Buffer.from(received);
  const b = Buffer.from(INTERNAL_SECRET);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

// ---------- HTTP: internal /publish endpoint and /health ----------
const server = http.createServer((req, res) => {
  if (req.method === "GET" && req.url === "/health") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ ok: true, connectedUsers: connectionsByUser.size }));
    return;
  }

  if (req.method === "POST" && req.url === "/publish") {
    if (!isSecretValid(String(req.headers["x-internal-secret"] ?? ""))) {
      res.writeHead(401).end();
      return;
    }
    let body = "";
    req.on("data", (chunk: Buffer) => {
      body += chunk;
      if (body.length > 10_000) req.destroy(); // size limit
    });
    req.on("end", () => {
      try {
        const { userId, event } = JSON.parse(body) as { userId: string; event: unknown };
        const sent = sendToUser(userId, { type: "notification", data: event });
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ sent }));
      } catch {
        res.writeHead(400).end();
      }
    });
    return;
  }

  res.writeHead(404).end();
});

// ---------- WebSocket ----------
const wss = new WebSocketServer({ noServer: true, maxPayload: 4 * 1024 }); // messages limited to 4 KB

server.on("upgrade", async (req, socket, head) => {
  const reject = (code: number, text: string) => {
    socket.write(`HTTP/1.1 ${code} ${text}\r\n\r\n`);
    socket.destroy();
  };

  // 1. Allowed origin prevents another site from opening connections through the user browser.
  const origin = req.headers.origin;
  if (origin && !ALLOWED_ORIGINS.includes(origin)) return reject(403, "Forbidden");

  // 2. Valid signed token.
  const token = new URL(req.url ?? "/", "http://localhost").searchParams.get("token");
  if (!token) return reject(401, "Unauthorized");
  try {
    const { payload } = await jwtVerify(token, TOKEN_SECRET, { algorithms: ["HS256"] });
    const userId = payload.sub;
    if (!userId) return reject(401, "Unauthorized");
    wss.handleUpgrade(req, socket, head, (ws) => onConnect(ws as Connection, userId));
  } catch {
    reject(401, "Unauthorized");
  }
});

function onConnect(ws: Connection, userId: string) {
  ws.alive = true;
  const connections = connectionsByUser.get(userId) ?? new Set<Connection>();
  connections.add(ws);
  connectionsByUser.set(userId, connections);
  console.log(`[ws] connected ${userId} (${connections.size} tab(s))`);

  ws.send(JSON.stringify({ type: "welcome", data: { connectedAt: new Date().toISOString() } }));

  ws.on("pong", () => (ws.alive = true));
  // The client does not need to send data; ignore all untrusted incoming messages.
  ws.on("message", () => undefined);
  ws.on("close", () => {
    connections.delete(ws);
    if (connections.size === 0) connectionsByUser.delete(userId);
    console.log(`[ws] disconnected ${userId}`);
  });
}

// Heartbeat: close connections that do not answer a ping within 30 seconds.
const heartbeat = setInterval(() => {
  for (const ws of wss.clients as Set<Connection>) {
    if (!ws.alive) {
      ws.terminate();
      continue;
    }
    ws.alive = false;
    ws.ping();
  }
}, 30_000);
wss.on("close", () => clearInterval(heartbeat));

server.listen(PORT, () => console.log(`[ws] WebSocket server at ws://localhost:${PORT}`));

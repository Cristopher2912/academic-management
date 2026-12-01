/**
 * gRPC demo: starts notificaciones-service and then runs notas-service.
 * Usage: npm run grpc:demo
 * They are TWO separate processes that talk over the network (port GRPC_PORT).
 */
import { spawn } from "node:child_process";
import path from "node:path";

// tsx runs with the same Node (no shell) so the process can be closed on Windows, Mac and Linux.
const cliTsx = require.resolve("tsx/cli");
const tsx = (archivo: string) =>
  spawn(process.execPath, [cliTsx, path.join(__dirname, archivo)], { stdio: ["ignore", "pipe", "inherit"] });

const servidor = tsx("server.ts");
servidor.stdout.on("data", (d: Buffer) => {
  process.stdout.write(d);
  if (d.toString().includes("listening")) {
    const cliente = tsx("client.ts");
    cliente.stdout.on("data", (c: Buffer) => process.stdout.write(c));
    cliente.on("exit", (codigo) => {
      servidor.kill();
      process.exit(codigo ?? 0);
    });
  }
});

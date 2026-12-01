/**
 * Demostración gRPC: levanta notificaciones-service y luego ejecuta notas-service.
 * Uso: npm run grpc:demo
 * Son DOS procesos distintos que se comunican por la red (puerto GRPC_PORT).
 */
import { spawn } from "node:child_process";
import path from "node:path";

// Se ejecuta tsx con el mismo Node (sin shell) para poder cerrar el proceso en Windows, Mac y Linux.
const cliTsx = require.resolve("tsx/cli");
const tsx = (archivo: string) =>
  spawn(process.execPath, [cliTsx, path.join(__dirname, archivo)], { stdio: ["ignore", "pipe", "inherit"] });

const servidor = tsx("server.ts");
servidor.stdout.on("data", (d: Buffer) => {
  process.stdout.write(d);
  if (d.toString().includes("escuchando")) {
    const cliente = tsx("client.ts");
    cliente.stdout.on("data", (c: Buffer) => process.stdout.write(c));
    cliente.on("exit", (codigo) => {
      servidor.kill();
      process.exit(codigo ?? 0);
    });
  }
});

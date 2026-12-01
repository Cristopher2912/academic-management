/**
 * gRPC demonstration: starts notifications-service, then grades-service.
 * Usage: npm run grpc:demo
 * Runs two separate processes communicating over the network on GRPC_PORT.
 */
import { spawn } from "node:child_process";
import path from "node:path";

// Run tsx with the same Node executable without a shell, allowing process cleanup on Windows, macOS, and Linux.
const cliTsx = require.resolve("tsx/cli");
const tsx = (file: string) =>
  spawn(process.execPath, [cliTsx, path.join(__dirname, file)], { stdio: ["ignore", "pipe", "inherit"] });

const server = tsx("server.ts");
server.stdout.on("data", (d: Buffer) => {
  process.stdout.write(d);
  if (d.toString().includes("listening")) {
    const client = tsx("client.ts");
    client.stdout.on("data", (c: Buffer) => process.stdout.write(c));
    client.on("exit", (code) => {
      server.kill();
      process.exit(code ?? 0);
    });
  }
});

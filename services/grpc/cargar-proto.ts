// Loads the .proto at runtime with @grpc/proto-loader (no code generation).
import path from "node:path";
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";

try {
  process.loadEnvFile(); // .env with GRPC_PORT and GRPC_TOKEN (Node 20.12+)
} catch {
  /* no .env: the default values are used */
}

const definicion = protoLoader.loadSync(path.join(__dirname, "notificaciones.proto"), {
  keepCase: false, // student_id → studentId in JavaScript
  longs: String,
  enums: String,
  defaults: true,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const paquete = grpc.loadPackageDefinition(definicion) as any;
export const NotificacionesService = paquete.academico.Notificaciones as grpc.ServiceClientConstructor;
export const PUERTO_GRPC = Number(process.env.GRPC_PORT ?? 50051);
export const TOKEN_GRPC = process.env.GRPC_TOKEN ?? "token-demo-grpc";

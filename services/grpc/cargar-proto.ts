// Carga el .proto en tiempo de ejecución con @grpc/proto-loader (sin generar código).
import path from "node:path";
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";

try {
  process.loadEnvFile(); // .env con GRPC_PORT y GRPC_TOKEN (Node 20.12+)
} catch {
  /* sin .env: se usan los valores por defecto */
}

const definicion = protoLoader.loadSync(path.join(__dirname, "notificaciones.proto"), {
  keepCase: false, // student_id → studentId en JavaScript
  longs: String,
  enums: String,
  defaults: true,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const paquete = grpc.loadPackageDefinition(definicion) as any;
export const NotificacionesService = paquete.academico.Notificaciones as grpc.ServiceClientConstructor;
export const PUERTO_GRPC = Number(process.env.GRPC_PORT ?? 50051);
export const TOKEN_GRPC = process.env.GRPC_TOKEN ?? "token-demo-grpc";

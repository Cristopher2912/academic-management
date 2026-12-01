// Load the .proto at runtime with @grpc/proto-loader without generating code.
import path from "node:path";
import * as grpc from "@grpc/grpc-js";
import * as protoLoader from "@grpc/proto-loader";

try {
  process.loadEnvFile(); // .env containing GRPC_PORT and GRPC_TOKEN (Node 20.12+)
} catch {
  /* without .env: use default values */
}

const definition = protoLoader.loadSync(path.join(__dirname, "notifications.proto"), {
  keepCase: false, // student_id → studentId in JavaScript
  longs: String,
  enums: String,
  defaults: true,
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const packageDefinition = grpc.loadPackageDefinition(definition) as any;
export const NotificationsService = packageDefinition.academic.Notifications as grpc.ServiceClientConstructor;
export const GRPC_PORT = Number(process.env.GRPC_PORT ?? 50051);
export const GRPC_TOKEN = process.env.GRPC_TOKEN ?? "token-demo-grpc";

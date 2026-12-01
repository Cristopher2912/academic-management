/**
 * notas-service (gRPC client) – Owner: Sarith Chamorro
 * Simulates the grades service notifying the notifications service when a grade is published.
 */
import * as grpc from "@grpc/grpc-js";

import { NotificacionesService, PUERTO_GRPC, TOKEN_GRPC } from "./cargar-proto";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const cliente = new NotificacionesService(`localhost:${PUERTO_GRPC}`, grpc.credentials.createInsecure()) as any;

const metadata = new grpc.Metadata();
metadata.set("authorization", `Bearer ${TOKEN_GRPC}`);

// Deadline: if there is no answer within 3 s, the call is cancelled (it never hangs).
const deadline = () => new Date(Date.now() + 3000);

cliente.SendNotice(
  { studentId: "jperez@uce.edu.ec", title: "Grade published", text: "Programación Web – Partial 2: 9.50" },
  metadata,
  { deadline: deadline() },
  (error: grpc.ServiceError | null, respuesta: { id: string; status: string; createdAt: string }) => {
    if (error) {
      console.error(`[notas-service] error ${grpc.status[error.code]}: ${error.details}`);
      process.exit(1);
    }
    console.log("[notas-service] 1) UNARY call SendNotice →", respuesta);
    console.log("[notas-service] 2) STREAMING WatchDelivery:");

    const stream = cliente.WatchDelivery({ noticeId: respuesta.id }, metadata);
    stream.on("data", (evento: { status: string; at: string }) => console.log(`     event → ${evento.status} (${evento.at})`));
    stream.on("end", () => {
      console.log("[notas-service] stream finished.");
      process.exit(0);
    });
    stream.on("error", (e: grpc.ServiceError) => {
      console.error("[notas-service] stream error:", e.details);
      process.exit(1);
    });
  },
);

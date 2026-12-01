/**
 * notas-service (cliente gRPC) – Responsable: Sarith Chamorro
 * Simula que el servicio de notas avisa al servicio de notificaciones al publicar una nota.
 */
import * as grpc from "@grpc/grpc-js";

import { NotificacionesService, PUERTO_GRPC, TOKEN_GRPC } from "./cargar-proto";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const cliente = new NotificacionesService(`localhost:${PUERTO_GRPC}`, grpc.credentials.createInsecure()) as any;

const metadata = new grpc.Metadata();
metadata.set("authorization", `Bearer ${TOKEN_GRPC}`);

// Deadline: si no hay respuesta en 3 s, la llamada se cancela (no se queda colgada).
const deadline = () => new Date(Date.now() + 3000);

cliente.SendNotice(
  { studentId: "jperez@uce.edu.ec", title: "Nota publicada", text: "Programación Web – Parcial 2: 9.50" },
  metadata,
  { deadline: deadline() },
  (error: grpc.ServiceError | null, respuesta: { id: string; status: string; createdAt: string }) => {
    if (error) {
      console.error(`[notas-service] error ${grpc.status[error.code]}: ${error.details}`);
      process.exit(1);
    }
    console.log("[notas-service] 1) Llamada UNARIA SendNotice →", respuesta);
    console.log("[notas-service] 2) STREAMING WatchDelivery:");

    const stream = cliente.WatchDelivery({ noticeId: respuesta.id }, metadata);
    stream.on("data", (evento: { status: string; at: string }) => console.log(`     evento → ${evento.status} (${evento.at})`));
    stream.on("end", () => {
      console.log("[notas-service] stream terminado.");
      process.exit(0);
    });
    stream.on("error", (e: grpc.ServiceError) => {
      console.error("[notas-service] error en stream:", e.details);
      process.exit(1);
    });
  },
);

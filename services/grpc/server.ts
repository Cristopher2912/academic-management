/**
 * notificaciones-service (gRPC server) – Owner: Sarith Chamorro
 * Receives notices from other services and streams their delivery status.
 */
import crypto from "node:crypto";
import * as grpc from "@grpc/grpc-js";

import { NotificacionesService, PUERTO_GRPC, TOKEN_GRPC } from "./cargar-proto";

type Aviso = { id: string; studentId: string; title: string; text: string; createdAt: string };
const avisos = new Map<string, Aviso>();

/** Service-to-service authentication: token in the call metadata. */
function autorizado(metadata: grpc.Metadata) {
  return metadata.get("authorization")[0] === `Bearer ${TOKEN_GRPC}`;
}

const implementacion: grpc.UntypedServiceImplementation = {
  // Unary call
  SendNotice(
    llamada: grpc.ServerUnaryCall<{ studentId: string; title: string; text: string }, unknown>,
    responder: grpc.sendUnaryData<unknown>,
  ) {
    if (!autorizado(llamada.metadata)) {
      return responder({ code: grpc.status.UNAUTHENTICATED, message: "Invalid token" });
    }
    const { studentId, title, text } = llamada.request;
    if (!studentId || !title) {
      return responder({ code: grpc.status.INVALID_ARGUMENT, message: "studentId and title are required" });
    }
    const aviso: Aviso = { id: crypto.randomUUID(), studentId, title, text, createdAt: new Date().toISOString() };
    avisos.set(aviso.id, aviso);
    console.log(`[notificaciones-service] SendNotice → ${aviso.id} for ${studentId}`);
    responder(null, { id: aviso.id, status: "PENDIENTE", createdAt: aviso.createdAt });
  },

  // Server streaming: sends 3 events 700 ms apart.
  WatchDelivery(llamada: grpc.ServerWritableStream<{ noticeId: string }, unknown>) {
    if (!autorizado(llamada.metadata)) {
      llamada.destroy(Object.assign(new Error("Invalid token"), { code: grpc.status.UNAUTHENTICATED }));
      return;
    }
    const { noticeId } = llamada.request;
    if (!avisos.has(noticeId)) {
      llamada.destroy(Object.assign(new Error("Notice not found"), { code: grpc.status.NOT_FOUND }));
      return;
    }
    const estados = ["PENDIENTE", "ENVIADA", "ENTREGADA"];
    estados.forEach((status, i) => {
      setTimeout(() => {
        llamada.write({ noticeId, status, at: new Date().toISOString() });
        if (i === estados.length - 1) llamada.end();
      }, i * 700);
    });
  },
};

const servidor = new grpc.Server();
servidor.addService(NotificacionesService.service, implementacion);
// Locally the connection is unencrypted; in production: grpc.ServerCredentials.createSsl(...) (TLS).
servidor.bindAsync(`0.0.0.0:${PUERTO_GRPC}`, grpc.ServerCredentials.createInsecure(), (error, puerto) => {
  if (error) throw error;
  console.log(`[notificaciones-service] listening for gRPC on port ${puerto}`);
});

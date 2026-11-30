/**
 * notificaciones-service (servidor gRPC) – Responsable: Sarith Chamorro
 * Recibe avisos de otros servicios y transmite el estado de entrega en streaming.
 */
import crypto from "node:crypto";
import * as grpc from "@grpc/grpc-js";

import { NotificacionesService, PUERTO_GRPC, TOKEN_GRPC } from "./cargar-proto";

type Aviso = { id: string; studentId: string; title: string; text: string; createdAt: string };
const avisos = new Map<string, Aviso>();

/** Autenticación entre servicios: token en los metadatos de la llamada. */
function autorizado(metadata: grpc.Metadata) {
  return metadata.get("authorization")[0] === `Bearer ${TOKEN_GRPC}`;
}

const implementacion: grpc.UntypedServiceImplementation = {
  // Llamada unaria
  SendNotice(
    llamada: grpc.ServerUnaryCall<{ studentId: string; title: string; text: string }, unknown>,
    responder: grpc.sendUnaryData<unknown>,
  ) {
    if (!autorizado(llamada.metadata)) {
      return responder({ code: grpc.status.UNAUTHENTICATED, message: "Token inválido" });
    }
    const { studentId, title, text } = llamada.request;
    if (!studentId || !title) {
      return responder({ code: grpc.status.INVALID_ARGUMENT, message: "studentId y title son obligatorios" });
    }
    const aviso: Aviso = { id: crypto.randomUUID(), studentId, title, text, createdAt: new Date().toISOString() };
    avisos.set(aviso.id, aviso);
    console.log(`[notificaciones-service] SendNotice → ${aviso.id} para ${studentId}`);
    responder(null, { id: aviso.id, status: "PENDIENTE", createdAt: aviso.createdAt });
  },

  // Streaming del servidor: envía 3 eventos con 700 ms de separación.
  WatchDelivery(llamada: grpc.ServerWritableStream<{ noticeId: string }, unknown>) {
    if (!autorizado(llamada.metadata)) {
      llamada.destroy(Object.assign(new Error("Token inválido"), { code: grpc.status.UNAUTHENTICATED }));
      return;
    }
    const { noticeId } = llamada.request;
    if (!avisos.has(noticeId)) {
      llamada.destroy(Object.assign(new Error("Aviso no encontrado"), { code: grpc.status.NOT_FOUND }));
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
// En local se usa conexión sin cifrar; en producción: grpc.ServerCredentials.createSsl(...) (TLS).
servidor.bindAsync(`0.0.0.0:${PUERTO_GRPC}`, grpc.ServerCredentials.createInsecure(), (error, puerto) => {
  if (error) throw error;
  console.log(`[notificaciones-service] escuchando gRPC en el puerto ${puerto}`);
});

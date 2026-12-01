/**
 * notifications-service (gRPC server) — Sarith Chamorro.
 * Receives notices from other services and streams delivery updates.
 */
import crypto from "node:crypto";
import * as grpc from "@grpc/grpc-js";

import { NotificationsService, GRPC_PORT, GRPC_TOKEN } from "./load-proto";

type Notice = { id: string; studentId: string; title: string; text: string; createdAt: string };
const notices = new Map<string, Notice>();

/** Service authentication: token in call metadata. */
function isAuthorized(metadata: grpc.Metadata) {
  return metadata.get("authorization")[0] === `Bearer ${GRPC_TOKEN}`;
}

const implementation: grpc.UntypedServiceImplementation = {
  // Unary call
  SendNotice(
    call: grpc.ServerUnaryCall<{ studentId: string; title: string; text: string }, unknown>,
    respond: grpc.sendUnaryData<unknown>,
  ) {
    if (!isAuthorized(call.metadata)) {
      return respond({ code: grpc.status.UNAUTHENTICATED, message: "Invalid token" });
    }
    const { studentId, title, text } = call.request;
    if (!studentId || !title) {
      return respond({ code: grpc.status.INVALID_ARGUMENT, message: "studentId and title are required" });
    }
    const warning: Notice = { id: crypto.randomUUID(), studentId, title, text, createdAt: new Date().toISOString() };
    notices.set(warning.id, warning);
    console.log(`[notifications-service] SendNotice → ${warning.id} for ${studentId}`);
    respond(null, { id: warning.id, status: "PENDING", createdAt: warning.createdAt });
  },

  // Server streaming: send three events 700 milliseconds apart.
  WatchDelivery(call: grpc.ServerWritableStream<{ noticeId: string }, unknown>) {
    if (!isAuthorized(call.metadata)) {
      call.destroy(Object.assign(new Error("Invalid token"), { code: grpc.status.UNAUTHENTICATED }));
      return;
    }
    const { noticeId } = call.request;
    if (!notices.has(noticeId)) {
      call.destroy(Object.assign(new Error("Notice not found"), { code: grpc.status.NOT_FOUND }));
      return;
    }
    const statuses = ["PENDING", "SENT", "DELIVERED"];
    statuses.forEach((status, i) => {
      setTimeout(() => {
        call.write({ noticeId, status, at: new Date().toISOString() });
        if (i === statuses.length - 1) call.end();
      }, i * 700);
    });
  },
};

const server = new grpc.Server();
server.addService(NotificationsService.service, implementation);
// Local connections are unencrypted; production uses grpc.ServerCredentials.createSsl(...) (TLS).
server.bindAsync(`0.0.0.0:${GRPC_PORT}`, grpc.ServerCredentials.createInsecure(), (error, port) => {
  if (error) throw error;
  console.log(`[notifications-service] listening for gRPC on port ${port}`);
});

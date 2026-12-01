/**
 * grades-service (gRPC client) — Sarith Chamorro.
 * Simulates notifying the notification service when a grade is published.
 */
import * as grpc from "@grpc/grpc-js";

import { NotificationsService, GRPC_PORT, GRPC_TOKEN } from "./load-proto";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const client = new NotificationsService(`localhost:${GRPC_PORT}`, grpc.credentials.createInsecure()) as any;

const metadata = new grpc.Metadata();
metadata.set("authorization", `Bearer ${GRPC_TOKEN}`);

// Deadline: cancel the call if no response arrives within three seconds.
const deadline = () => new Date(Date.now() + 3000);

client.SendNotice(
  { studentId: "jperez@uce.edu.ec", title: "Grade published", text: "Web Programming – Midterm 2: 9.50" },
  metadata,
  { deadline: deadline() },
  (error: grpc.ServiceError | null, response: { id: string; status: string; createdAt: string }) => {
    if (error) {
      console.error(`[grades-service] error ${grpc.status[error.code]}: ${error.details}`);
      process.exit(1);
    }
    console.log("[grades-service] 1) UNARY call SendNotice →", response);
    console.log("[grades-service] 2) STREAMING WatchDelivery:");

    const stream = client.WatchDelivery({ noticeId: response.id }, metadata);
    stream.on("data", (event: { status: string; at: string }) => console.log(`     event → ${event.status} (${event.at})`));
    stream.on("end", () => {
      console.log("[grades-service] stream ended.");
      process.exit(0);
    });
    stream.on("error", (e: grpc.ServiceError) => {
      console.error("[grades-service] stream error:", e.details);
      process.exit(1);
    });
  },
);

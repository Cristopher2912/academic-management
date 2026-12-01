
import { describe, expect, it } from "vitest";
import { signPayload, isSignatureValid } from "@/server/webhook-signature";

const body = JSON.stringify({ id: "evt_1", type: "message.delivered", data: { notificationId: "n1" } });
const ts = "1764400000";

describe("Webhook signatures", () => {
  it("accepts the correct signature", () => {
    expect(isSignatureValid(body, ts, signPayload(body, ts, "secret"), "secret")).toBe(true);
  });
  it("rejects a modified request body", () => {
    const signature = signPayload(body, ts, "secret");
    expect(isSignatureValid(body.replace("delivered", "failed"), ts, signature, "secret")).toBe(false);
  });
  it("rejects a modified timestamp to prevent replay", () => {
    expect(isSignatureValid(body, "1764400999", signPayload(body, ts, "secret"), "secret")).toBe(false);
  });
  it("rejects a different secret", () => {
    expect(isSignatureValid(body, ts, signPayload(body, ts, "different"), "secret")).toBe(false);
  });
  it("rejects malformed signatures without throwing", () => {
    expect(isSignatureValid(body, ts, "not-hexadecimal", "secret")).toBe(false);
  });
});

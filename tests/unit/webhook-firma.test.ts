// Verificación de firma HMAC del webhook.
import { describe, expect, it } from "vitest";
import { firmar, firmaValida } from "@/server/webhook-firma";

const cuerpo = JSON.stringify({ id: "evt_1", type: "message.delivered", data: { notificacionId: "n1" } });
const ts = "1764400000";

describe("Firma del webhook", () => {
  it("acepta la firma correcta", () => {
    expect(firmaValida(cuerpo, ts, firmar(cuerpo, ts, "secreto"), "secreto")).toBe(true);
  });
  it("rechaza si el cuerpo fue modificado", () => {
    const firma = firmar(cuerpo, ts, "secreto");
    expect(firmaValida(cuerpo.replace("delivered", "failed"), ts, firma, "secreto")).toBe(false);
  });
  it("rechaza si el timestamp fue modificado (evita reenvíos)", () => {
    expect(firmaValida(cuerpo, "1764400999", firmar(cuerpo, ts, "secreto"), "secreto")).toBe(false);
  });
  it("rechaza con otro secreto", () => {
    expect(firmaValida(cuerpo, ts, firmar(cuerpo, ts, "otro"), "secreto")).toBe(false);
  });
  it("rechaza firmas con formato inválido sin lanzar error", () => {
    expect(firmaValida(cuerpo, ts, "no-es-hex", "secreto")).toBe(false);
  });
});

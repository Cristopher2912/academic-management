// MON-06 / A10: los errores no exponen detalles internos.
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { HttpError, respuestaDeError } from "@/lib/errors";

describe("Manejo de errores", () => {
  it("un error inesperado responde 500 genérico, sin el mensaje interno", async () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const r = respuestaDeError(new Error("connect ECONNREFUSED 10.0.0.5:5432 password=secreta"));
    const cuerpo = await r.json();
    expect(r.status).toBe(500);
    expect(JSON.stringify(cuerpo)).not.toContain("ECONNREFUSED");
    expect(JSON.stringify(cuerpo)).not.toContain("secreta");
  });
  it("un HttpError conserva su código y mensaje público", async () => {
    const r = respuestaDeError(new HttpError(403, "No tienes permiso."));
    expect(r.status).toBe(403);
    expect((await r.json()).error).toBe("No tienes permiso.");
  });
  it("un error de Zod responde 400 con los campos", async () => {
    const resultado = z.object({ valor: z.number().max(10) }).safeParse({ valor: 20 });
    const r = respuestaDeError(resultado.error);
    expect(r.status).toBe(400);
    expect((await r.json()).campos[0].campo).toBe("valor");
  });
});

// MON-02: límite de intentos contra fuerza bruta.
import { describe, expect, it } from "vitest";
import { consultarLimite, limitar } from "@/server/rate-limit";

describe("Límite de intentos", () => {
  it("bloquea a partir del intento 6 dentro de la ventana", () => {
    const clave = `prueba:${Math.random()}`;
    for (let i = 0; i < 5; i++) expect(limitar(clave, 5, 60_000).permitido).toBe(true);
    expect(limitar(clave, 5, 60_000).permitido).toBe(false);
    expect(consultarLimite(clave, 5).bloqueado).toBe(true);
  });
  it("una clave nueva no está bloqueada", () => {
    expect(consultarLimite(`nueva:${Math.random()}`, 5).bloqueado).toBe(false);
  });
});

import { expect, test } from "@playwright/test";
import { CLAVE, USUARIOS } from "./ayuda";

test("El callback de credenciales también bloquea tras cinco fallos", async ({ request }) => {
  const headers = { "x-forwarded-for": "203.0.113.207" };
  const { csrfToken } = await (await request.get("/api/auth/csrf", { headers })).json();
  for (let intento = 0; intento < 5; intento++) {
    await request.post("/api/auth/callback/credentials", { headers, form: { csrfToken, email: USUARIOS.estudiante, password: "ClaveIncorrecta1" }, maxRedirects: 0 });
  }
  await request.post("/api/auth/callback/credentials", { headers, form: { csrfToken, email: USUARIOS.estudiante, password: CLAVE }, maxRedirects: 0 });
  const session = await (await request.get("/api/auth/session", { headers })).json();
  expect(session?.user).toBeUndefined();
});

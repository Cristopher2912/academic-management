/**
 * Pruebas de seguridad (matriz OWASP) – Kevin Tenorio
 * Se ejecutan SOLO contra el entorno propio (localhost o el despliegue del grupo).
 */
import crypto from "node:crypto";
import { expect, test } from "@playwright/test";
import { USUARIOS, iniciarSesion, idPorBusqueda } from "./ayuda";

test("A01: sin sesión, /admin redirige al login", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login/);
});

test("A01: un estudiante no puede usar la API de administración (403)", async ({ page }) => {
  await iniciarSesion(page, USUARIOS.estudiante);
  const r = await page.request.get("/api/usuarios");
  expect(r.status()).toBe(403);
});

test("A01: un estudiante no puede ver las notas de otro estudiante (403)", async ({ page, browser }) => {
  // Como admin se obtiene el id de otra estudiante.
  const admin = await browser.newPage();
  await iniciarSesion(admin, USUARIOS.admin);
  const idOtra = await idPorBusqueda(admin, "usuarios", USUARIOS.otroEstudiante);
  await admin.close();

  await iniciarSesion(page, USUARIOS.estudiante);
  const r = await page.request.get(`/api/notas?estudianteId=${idOtra}`);
  expect(r.status()).toBe(403);
});

test("A01: un docente no puede registrar notas en una materia ajena (403)", async ({ page, browser }) => {
  const admin = await browser.newPage();
  await iniciarSesion(admin, USUARIOS.admin);
  const idMateria = await idPorBusqueda(admin, "materias", "PW-701"); // la dicta María Fernández
  const { datos } = await (await admin.request.get(`/api/matriculas?materiaId=${idMateria}`)).json();
  await admin.close();

  await iniciarSesion(page, USUARIOS.otroDocente); // Carlos Jaramillo
  const r = await page.request.post("/api/notas", { data: { matriculaId: datos[0].id, tipo: "FINAL", valor: 10 } });
  expect(r.status()).toBe(403);
});

test("MON-01: una nota fuera de rango se rechaza en el servidor (400)", async ({ page }) => {
  await iniciarSesion(page, USUARIOS.docente);
  const r = await page.request.post("/api/notas", { data: { matriculaId: "abc123", tipo: "PARCIAL1", valor: 15 } });
  expect(r.status()).toBe(400);
  const cuerpo = await r.json();
  expect(cuerpo.campos.some((c: { campo: string }) => c.campo === "valor")).toBe(true);
});

test("A05: un intento de inyección SQL en la búsqueda no devuelve datos extra", async ({ page }) => {
  await iniciarSesion(page, USUARIOS.admin);
  const r = await page.request.get(`/api/usuarios?q=${encodeURIComponent("' OR 1=1 --")}`);
  expect(r.status()).toBe(200);
  expect((await r.json()).meta.total).toBe(0);
});

test("A10/MON-06: un JSON mal formado responde 400 sin detalles internos", async ({ page }) => {
  await iniciarSesion(page, USUARIOS.admin);
  const r = await page.request.post("/api/materias", { headers: { "Content-Type": "application/json" }, data: "{malformado" });
  expect(r.status()).toBe(400);
  expect(await r.text()).not.toMatch(/stack|at .*\.ts|prisma/i);
});

test("Webhook: firma inválida → 401 y firma válida → 200", async ({ request }) => {
  const cuerpo = JSON.stringify({ id: `evt_${crypto.randomUUID()}`, type: "message.delivered", data: { notificacionId: "no-existe" } });
  const ts = String(Math.floor(Date.now() / 1000));
  const falsa = await request.post("/api/webhooks/email", {
    headers: { "Content-Type": "application/json", "x-signature": "0".repeat(64), "x-timestamp": ts },
    data: cuerpo,
  });
  expect(falsa.status()).toBe(401);

  const firma = crypto.createHmac("sha256", process.env.WEBHOOK_SECRET ?? "").update(`${ts}.${cuerpo}`).digest("hex");
  const valida = await request.post("/api/webhooks/email", {
    headers: { "Content-Type": "application/json", "x-signature": firma, "x-timestamp": ts },
    data: cuerpo,
  });
  expect(valida.status()).toBe(200);
});

test("A02/MON-07: el servidor envía las cabeceras de seguridad", async ({ request }) => {
  const r = await request.get("/");
  const h = r.headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["strict-transport-security"]).toContain("max-age");
  expect(h["x-powered-by"]).toBeUndefined();
});

test("A02: la cookie de sesión es HttpOnly y SameSite=Lax", async ({ page, context }) => {
  await iniciarSesion(page, USUARIOS.estudiante);
  const cookie = (await context.cookies()).find((c) => c.name.includes("session-token"));
  expect(cookie?.httpOnly).toBe(true);
  expect(cookie?.sameSite).toBe("Lax");
});

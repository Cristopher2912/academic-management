import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { iniciarSesion, USUARIOS } from "./ayuda";

test("SSG: carreras conserva su hora de generación al recargar en producción", async ({ page }) => {
  await page.goto("/carreras");
  const etiqueta = page.getByText(/SSG.*generado/);
  const primera = await etiqueta.innerText();
  await page.waitForTimeout(1100); // La etiqueta tiene precisión de segundos.
  await page.reload();
  await expect(etiqueta).toHaveText(primera);
  await expect(page.getByRole("link", { name: /Sistemas de Información/ })).toBeVisible();
});

test("SSR: las notas se renderizan de nuevo para cada petición", async ({ page }) => {
  await iniciarSesion(page, USUARIOS.estudiante);
  await page.goto("/estudiante/notas");
  const etiqueta = page.getByText(/SSR.*generado/);
  const primera = await etiqueta.innerText();
  await page.waitForTimeout(1100);
  await page.reload();
  await expect(etiqueta).not.toHaveText(primera);
});

test("ISR: publicar un anuncio actualiza la página pública sin recompilar", async ({ page }) => {
  await page.goto("/anuncios");
  const titulo = `Aviso de verificación ${randomUUID()}`;
  await expect(page.getByRole("heading", { name: titulo })).toHaveCount(0);
  await iniciarSesion(page, USUARIOS.admin);
  const respuesta = await page.request.post("/api/anuncios", { data: { titulo, contenido: "Comprobación de regeneración incremental en el entorno local." } });
  expect(respuesta.status()).toBe(201);
  await expect.poll(async () => (await page.request.get("/anuncios")).text()).toContain(titulo);
  await page.goto("/anuncios");
  await expect(page.getByRole("heading", { name: titulo })).toBeVisible();
});

test("CSR: crear, desactivar y eliminar un usuario desde el panel", async ({ page }) => {
  await iniciarSesion(page, USUARIOS.admin);
  await page.goto("/admin");
  const correo = `prueba-${randomUUID()}@uce.edu.ec`;
  await page.getByRole("button", { name: "Nuevo usuario" }).click();
  const formulario = page.getByRole("dialog", { name: "Nuevo usuario" });
  await formulario.getByRole("textbox", { name: "Nombre", exact: true }).fill("Estudiante de verificación");
  await formulario.getByRole("textbox", { name: "Correo", exact: true }).fill(correo);
  await formulario.getByLabel("Contraseña").fill("Uce2026*Prueba");
  await formulario.getByRole("button", { name: "Crear", exact: true }).click();
  await expect(formulario).not.toBeVisible();
  await page.getByLabel("Buscar por nombre o correo").fill(correo);
  const fila = page.getByRole("row").filter({ hasText: correo });
  await expect(fila).toBeVisible();
  await fila.getByRole("button", { name: "Desactivar", exact: true }).click();
  await expect(fila.getByText("Inactivo", { exact: true })).toBeVisible();
  await fila.getByRole("button", { name: /Eliminar a/ }).click();
  const confirmacion = page.getByRole("dialog", { name: "Confirmar eliminación" });
  await expect(confirmacion).toBeVisible();
  await confirmacion.getByRole("button", { name: "Eliminar", exact: true }).click();
  await expect(confirmacion).not.toBeVisible();
  await expect(page.getByText("No hay registros.", { exact: true })).toBeVisible();
});

test("CSR: filtros, paginación y cambio de periodo consultan los datos correctos", async ({ page }) => {
  await iniciarSesion(page, USUARIOS.admin);
  await page.goto("/admin");
  await page.getByRole("button", { name: "Siguiente", exact: true }).click();
  await expect(page.getByRole("navigation", { name: "Paginación" })).toContainText("Página 2");
  await page.getByRole("combobox", { name: "Rol", exact: true }).selectOption("DOCENTE");
  await expect(page.getByRole("navigation", { name: "Paginación" })).toContainText("3 registros");
  await page.getByRole("tab", { name: "Matrículas", exact: true }).click();
  await expect(page.getByRole("table", { name: "Matrículas" })).toBeVisible();
  const consulta = page.waitForResponse(r => r.url().includes("/api/matriculas?") && r.url().includes("periodo=2026-1") && r.status() === 200);
  await page.getByRole("combobox", { name: "Periodo", exact: true }).selectOption("2026-1");
  await consulta;
  await expect(page.getByText("No hay registros.", { exact: true })).toBeVisible();
  await page.getByRole("combobox", { name: "Periodo", exact: true }).selectOption("2026-2");
  await expect(page.getByRole("table", { name: "Matrículas" })).toBeVisible();
});

test("Accesibilidad: las flechas trasladan el foco entre pestañas del administrador", async ({ page }) => {
  await iniciarSesion(page, USUARIOS.admin);
  await page.goto("/admin");
  await page.getByRole("tab", { name: "Usuarios", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  const materias = page.getByRole("tab", { name: "Materias", exact: true });
  await expect(materias).toBeFocused();
  await expect(materias).toHaveAttribute("aria-selected", "true");
});

test("Tiempo real: la campana recibe y permite marcar como leído el aviso de una nota", async ({ page, browser }) => {
  await iniciarSesion(page, USUARIOS.estudiante);
  await page.getByRole("button", { name: /Notificaciones:/ }).click();
  await expect(page.getByText("Tiempo real: conectado", { exact: true })).toBeVisible();
  const docente = await browser.newPage();
  try {
    await iniciarSesion(docente, USUARIOS.docente);
    const session = await (await page.request.get("/api/auth/session")).json();
    const materias = await (await docente.request.get("/api/materias?q=PW-701")).json();
    const matriculas = await (await docente.request.get(`/api/matriculas?materiaId=${materias.datos[0].id}`)).json();
    const matricula = matriculas.datos.find((m: { estudiante: { id: string } }) => m.estudiante.id === session.user.id);
    expect(matricula).toBeTruthy();
    const respuesta = await docente.request.post("/api/notas", { data: { matriculaId: matricula.id, tipo: "PARCIAL1", valor: 8.65 } });
    expect(respuesta.status()).toBe(201);
    await expect(page.getByRole("status").filter({ hasText: "Grade published:" })).toBeVisible();
    await page.getByRole("button", { name: "Marcar leídas", exact: true }).click();
    await expect(page.getByRole("button", { name: "Notificaciones: 0 sin leer", exact: true })).toBeVisible();
  } finally {
    await docente.close();
  }
});

test("Móvil: el panel usa tarjetas y conserva el modo oscuro", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await iniciarSesion(page, USUARIOS.admin);
  await page.goto("/admin");
  await expect(page.getByRole("list", { name: "Usuarios", exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "Usuarios", exact: true })).not.toBeVisible();
  await page.getByRole("button", { name: "Activar modo oscuro", exact: true }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.screenshot({ path: "test-results/evidencias/admin-movil-oscuro.png", fullPage: true, animations: "disabled" });
  await page.setViewportSize({ width: 1366, height: 900 });
  await expect(page.getByRole("table", { name: "Usuarios", exact: true })).toBeVisible();
  await page.screenshot({ path: "test-results/evidencias/admin-escritorio.png", fullPage: true, animations: "disabled" });
});

test("Campana: marca todas las propias aunque existan más de 20 avisos", async ({ page }) => {
  const db = new PrismaClient();
  const ids = Array.from({ length: 22 }, () => randomUUID());
  try {
    const estudiante = await db.user.findUniqueOrThrow({ where: { email: USUARIOS.estudiante } });
    const docente = await db.user.findUniqueOrThrow({ where: { email: USUARIOS.docente } });
    await db.notificacion.createMany({ data: ids.map((id, i) => ({ id, usuarioId: i === 21 ? docente.id : estudiante.id, titulo: "Aviso de regresión", mensaje: "Prueba de avisos pendientes", leida: false })) });
    await iniciarSesion(page, USUARIOS.estudiante);
    await page.getByRole("button", { name: /Notificaciones:/ }).click();
    await page.getByRole("button", { name: "Marcar leídas", exact: true }).click();
    await expect(page.getByRole("button", { name: "Notificaciones: 0 sin leer", exact: true })).toBeVisible();
    expect((await db.notificacion.findUniqueOrThrow({ where: { id: ids[21] } })).leida).toBe(false);
  } finally {
    await db.notificacion.deleteMany({ where: { id: { in: ids } } });
    await db.$disconnect();
  }
});

test("Periodo: cambiar desde página 2 vuelve a la primera página del nuevo periodo", async ({ page }) => {
  const db = new PrismaClient();
  const id = randomUUID();
  try {
    const estudiante = await db.user.findUniqueOrThrow({ where: { email: USUARIOS.estudiante } });
    const materia = await db.materia.findUniqueOrThrow({ where: { codigo: "PW-701" } });
    await db.matricula.create({ data: { id, estudianteId: estudiante.id, materiaId: materia.id, periodo: "2025-2" } });
    await iniciarSesion(page, USUARIOS.admin);
    await page.goto("/admin");
    await page.getByRole("tab", { name: "Matrículas", exact: true }).click();
    await page.getByRole("button", { name: "Siguiente", exact: true }).click();
    await expect(page.getByRole("navigation", { name: "Paginación" })).toContainText("Página 2");
    await page.getByRole("combobox", { name: "Periodo", exact: true }).selectOption("2025-2");
    await expect(page.getByRole("table", { name: "Matrículas", exact: true })).toContainText("Juan Pérez");
    await expect(page.getByRole("navigation", { name: "Paginación" })).toContainText("Página 1 de 1");
  } finally {
    await db.matricula.deleteMany({ where: { id } });
    await db.$disconnect();
  }
});

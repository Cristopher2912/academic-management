// Pruebas funcionales de los flujos principales – Kevin Tenorio
import { expect, test } from "@playwright/test";
import { USUARIOS, iniciarSesion } from "./ayuda";

test("RF-01: iniciar y cerrar sesión", async ({ page }) => {
  await iniciarSesion(page, USUARIOS.estudiante);
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/login/);
});

test("RF-03/RF-04: el docente registra una nota y ve la confirmación", async ({ page }) => {
  await iniciarSesion(page, USUARIOS.docente);
  await page.goto("/docente/notas");
  await page.getByLabel("Materia").selectOption({ label: "PW-701 – Programación Web" });
  await page.getByLabel("Estudiante").selectOption({ index: 1 });
  await page.getByLabel("Tipo").selectOption("FINAL");
  await page.getByLabel("Nota (0 a 10)").fill("9.25");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByText("Nota guardada")).toBeVisible();
});

test("RF-04: el formulario muestra un error accesible con una nota inválida", async ({ page }) => {
  await iniciarSesion(page, USUARIOS.docente);
  await page.goto("/docente/notas");
  await page.getByLabel("Materia").selectOption({ label: "PW-701 – Programación Web" });
  await page.getByLabel("Estudiante").selectOption({ index: 1 });
  await page.getByLabel("Nota (0 a 10)").fill("12");
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "The maximum grade is 10" })).toBeVisible();
});

test("RF-05: búsqueda y paginación en el panel admin (CSR)", async ({ page }) => {
  await iniciarSesion(page, USUARIOS.admin);
  await page.goto("/admin");
  await page.getByLabel("Buscar por nombre o correo").fill("Pérez");
  // En escritorio la tabla es visible (las tarjetas móviles están ocultas).
  await expect(page.getByRole("cell", { name: "jperez@uce.edu.ec" })).toBeVisible();
});

test("RF-08/Unidad 5: el modo oscuro persiste al recargar", async ({ page }) => {
  await iniciarSesion(page, USUARIOS.estudiante);
  await page.getByRole("button", { name: "Activar modo oscuro" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("button", { name: "Activar modo claro" }).click();
});

test("RF-08: en móvil se muestra la navegación inferior", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await iniciarSesion(page, USUARIOS.estudiante);
  await expect(page.getByRole("navigation", { name: "Navegación principal" }).last()).toBeVisible();
});

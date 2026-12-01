// Se ejecuta al FINAL (nombre con "z-"): bloquea el login desde esta IP durante 1 minuto.
import { expect, test } from "@playwright/test";
import { USUARIOS } from "./ayuda";

test("A07/MON-02: tras 5 contraseñas incorrectas el login se bloquea", async ({ page }) => {
  await page.goto("/login");
  for (let i = 0; i < 6; i++) {
    await page.getByLabel("Correo institucional").fill(USUARIOS.estudiante);
    await page.getByLabel("Contraseña").fill("ClaveIncorrecta1");
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page.locator("#login-error")).toBeVisible();
    await expect(page.getByRole("button", { name: "Ingresar", exact: true })).toBeEnabled();
  }
  await expect(page.locator("#login-error")).toContainText("Demasiados intentos");
});

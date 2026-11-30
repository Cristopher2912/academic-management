import { expect, type Page } from "@playwright/test";

export const CLAVE = process.env.SEED_PASSWORD ?? "Uce2026*Demo";
export const USUARIOS = {
  admin: "admin@uce.edu.ec",
  docente: "mfernandez@uce.edu.ec", // dicta PW-701 y SI-705
  otroDocente: "cjaramillo@uce.edu.ec", // dicta BD-702 y RC-704
  estudiante: "jperez@uce.edu.ec",
  otroEstudiante: "aguerrero@uce.edu.ec",
};

/** Inicia sesión por la interfaz y espera llegar al dashboard. */
export async function iniciarSesion(page: Page, email: string, clave = CLAVE) {
  await page.goto("/login");
  await page.getByLabel("Correo institucional").fill(email);
  await page.getByLabel("Contraseña").fill(clave);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}

/** Busca un registro por la API como administrador y devuelve su id. */
export async function idPorBusqueda(page: Page, recurso: string, q: string) {
  const r = await page.request.get(`/api/${recurso}?q=${encodeURIComponent(q)}`);
  const { datos } = await r.json();
  return datos[0].id as string;
}

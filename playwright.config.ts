// Pruebas end-to-end (Playwright) – Kevin Tenorio
// Requiere la BD con el seed cargado. Levanta la app automáticamente si no está corriendo.
import { defineConfig, devices } from "@playwright/test";

try {
  process.loadEnvFile(); // WEBHOOK_SECRET y SEED_PASSWORD desde .env
} catch {
  /* en CI vienen del entorno */
}

const baseURL = process.env.E2E_BASE_URL ?? process.env.AUTH_URL ?? "http://localhost:3000";
const puerto = new URL(baseURL).port || "3000";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1, // en serie: comparten la misma base de datos
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "escritorio", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: {
    command: process.env.E2E_SERVER_COMMAND ?? `npm run build && npm start -- --port ${puerto} --hostname 127.0.0.1`,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});

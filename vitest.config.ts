// Configuración de pruebas unitarias (Vitest) – Kevin Tenorio
import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
    env: { WEBHOOK_SECRET: "secreto-de-prueba" },
  },
});

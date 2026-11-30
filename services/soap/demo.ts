/**
 * Demostración SOAP: levanta el servicio y lo consume con un cliente generado desde el WSDL.
 * Uso: npm run soap:demo
 * Muestra el XML del Envelope enviado (Header con WS-Security + Body) y la respuesta.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import * as soap from "soap";

try {
  process.loadEnvFile();
} catch {
  /* sin .env */
}

const PUERTO = Number(process.env.SOAP_PORT ?? 8001);
const URL_WSDL = `http://localhost:${PUERTO}/soap/academic?wsdl`;

const cliTsx = require.resolve("tsx/cli");
const servidor = spawn(process.execPath, [cliTsx, path.join(__dirname, "server.ts")], {
  stdio: ["ignore", "pipe", "inherit"],
});

async function consumir() {
  // El cliente se construye LEYENDO el WSDL: conoce operaciones, tipos y endpoint.
  const cliente = await soap.createClientAsync(URL_WSDL);
  // PasswordText envía la clave tal cual: en producción solo sobre HTTPS (TLS).
  cliente.setSecurity(
    new soap.WSSecurity(process.env.SOAP_USER ?? "servicio-academico", process.env.SOAP_PASSWORD ?? "clave-demo-soap", {
      passwordType: "PasswordText",
    }),
  );

  console.log("\nOperaciones descritas en el WSDL:", JSON.stringify(cliente.describe(), null, 2));

  const [respuesta] = await cliente.GetGradesAsync({ studentEmail: "jperez@uce.edu.ec" });
  console.log("\n--- Envelope SOAP enviado ---\n", cliente.lastRequest);
  console.log("\n--- Respuesta (convertida a objeto) ---\n", JSON.stringify(respuesta, null, 2));

  // Prueba de seguridad: credenciales incorrectas → SOAP Fault.
  cliente.setSecurity(new soap.WSSecurity("intruso", "clave-falsa", { passwordType: "PasswordText" }));
  try {
    await cliente.GetGradesAsync({ studentEmail: "jperez@uce.edu.ec" });
  } catch (e) {
    console.log("\nCon credenciales falsas → SOAP Fault:", (e as Error).message.slice(0, 120));
  }
}

servidor.stdout.on("data", (d: Buffer) => {
  process.stdout.write(d);
  if (d.toString().includes("escuchando")) {
    consumir()
      .catch((e) => console.error("Error del cliente SOAP:", e.message))
      .finally(() => {
        servidor.kill();
        process.exit(0);
      });
  }
});

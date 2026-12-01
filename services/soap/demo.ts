/**
 * SOAP demo: starts the service and consumes it with a client generated from the WSDL.
 * Usage: npm run soap:demo
 * Prints the XML of the Envelope sent (Header with WS-Security + Body) and the response.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import * as soap from "soap";

try {
  process.loadEnvFile();
} catch {
  /* no .env */
}

const PUERTO = Number(process.env.SOAP_PORT ?? 8001);
const URL_WSDL = `http://localhost:${PUERTO}/soap/academic?wsdl`;

const cliTsx = require.resolve("tsx/cli");
const servidor = spawn(process.execPath, [cliTsx, path.join(__dirname, "server.ts")], {
  stdio: ["ignore", "pipe", "inherit"],
});

async function consumir() {
  // The client is built by READING the WSDL: it knows the operations, types and endpoint.
  const cliente = await soap.createClientAsync(URL_WSDL);
  // PasswordText sends the password as is: in production only over HTTPS (TLS).
  cliente.setSecurity(
    new soap.WSSecurity(process.env.SOAP_USER ?? "servicio-academico", process.env.SOAP_PASSWORD ?? "clave-demo-soap", {
      passwordType: "PasswordText",
    }),
  );

  console.log("\nOperations described in the WSDL:", JSON.stringify(cliente.describe(), null, 2));

  const [respuesta] = await cliente.GetGradesAsync({ studentEmail: "jperez@uce.edu.ec" });
  console.log("\n--- SOAP Envelope sent ---\n", cliente.lastRequest);
  console.log("\n--- Response (converted to an object) ---\n", JSON.stringify(respuesta, null, 2));

  // Security test: wrong credentials → SOAP Fault.
  cliente.setSecurity(new soap.WSSecurity("intruso", "clave-falsa", { passwordType: "PasswordText" }));
  try {
    await cliente.GetGradesAsync({ studentEmail: "jperez@uce.edu.ec" });
  } catch (e) {
    console.log("\nWith fake credentials → SOAP Fault:", (e as Error).message.slice(0, 120));
  }
}

servidor.stdout.on("data", (d: Buffer) => {
  process.stdout.write(d);
  if (d.toString().includes("listening")) {
    consumir()
      .catch((e) => console.error("SOAP client error:", e.message))
      .finally(() => {
        servidor.kill();
        process.exit(0);
      });
  }
});

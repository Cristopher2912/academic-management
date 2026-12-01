/**
 * SOAP demonstration: starts the service and consumes it with a WSDL generated client.
 * Usage: npm run soap:demo
 * Prints the sent SOAP envelope, WS-Security header, response, and invalid-credential fault.
 */
import { spawn } from "node:child_process";
import path from "node:path";
import * as soap from "soap";

try {
  process.loadEnvFile();
} catch {
  /* without .env */
}

const PORT = Number(process.env.SOAP_PORT ?? 8001);
const URL_WSDL = `http://localhost:${PORT}/soap/academic?wsdl`;

const cliTsx = require.resolve("tsx/cli");
const server = spawn(process.execPath, [cliTsx, path.join(__dirname, "server.ts")], {
  stdio: ["ignore", "pipe", "inherit"],
});

async function consume() {
  // Build the client from the WSDL so it knows the operations, types, and endpoint.
  const client = await soap.createClientAsync(URL_WSDL);
  // PasswordText sends the password as text; use HTTPS (TLS) in production.
  client.setSecurity(
    new soap.WSSecurity(process.env.SOAP_USER ?? "service-academic", process.env.SOAP_PASSWORD ?? "key-demo-soap", {
      passwordType: "PasswordText",
    }),
  );

  console.log("\nOperations described in the WSDL:", JSON.stringify(client.describe(), null, 2));

  const [response] = await client.GetGradesAsync({ studentEmail: "jperez@uce.edu.ec" });
  console.log("\n--- Sent SOAP envelope ---\n", client.lastRequest);
  console.log("\n--- Response (converted to an object) ---\n", JSON.stringify(response, null, 2));

  // Security check: invalid credentials → SOAP Fault.
  client.setSecurity(new soap.WSSecurity("intruder", "invalid-key", { passwordType: "PasswordText" }));
  try {
    await client.GetGradesAsync({ studentEmail: "jperez@uce.edu.ec" });
  } catch (e) {
    console.log("\nWith invalid credentials → SOAP Fault:", (e as Error).message.slice(0, 120));
  }
}

server.stdout.on("data", (d: Buffer) => {
  process.stdout.write(d);
  if (d.toString().includes("listening")) {
    consume()
      .catch((e) => console.error("SOAP client error:", e.message))
      .finally(() => {
        server.kill();
        process.exit(0);
      });
  }
});

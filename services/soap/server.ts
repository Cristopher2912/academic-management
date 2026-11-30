/**
 * Servicio SOAP académico – Responsable: Sarith Chamorro
 * Expone la operación GetGrades definida en academic.wsdl. Lee las notas reales de PostgreSQL.
 * Seguridad: WS-Security UsernameToken en el Header del mensaje (credenciales de servicio en .env).
 */
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import crypto from "node:crypto";
import * as soap from "soap";
import { PrismaClient } from "@prisma/client";

try {
  process.loadEnvFile();
} catch {
  /* sin .env */
}

const PUERTO = Number(process.env.SOAP_PORT ?? 8001);
const USUARIO = process.env.SOAP_USER ?? "servicio-academico";
const CLAVE = process.env.SOAP_PASSWORD ?? "clave-demo-soap";
const prisma = new PrismaClient();
const wsdl = fs.readFileSync(path.join(__dirname, "academic.wsdl"), "utf8");

const iguales = (a: string, b: string) =>
  a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

// Implementación: Servicio → Puerto → Operación (los mismos nombres del WSDL).
const servicio = {
  AcademicService: {
    AcademicPort: {
      async GetGrades(args: { studentEmail?: string; period?: string }) {
        const email = String(args.studentEmail ?? "").trim().toLowerCase();
        if (!email) throw { Fault: { faultcode: "soap:Client", faultstring: "studentEmail es obligatorio" } };

        const estudiante = await prisma.user.findUnique({ where: { email }, select: { id: true, nombre: true, rol: true } });
        if (!estudiante || estudiante.rol !== "ESTUDIANTE") {
          throw { Fault: { faultcode: "soap:Client", faultstring: "Estudiante no encontrado" } };
        }

        const notas = await prisma.nota.findMany({
          where: { matricula: { estudianteId: estudiante.id, ...(args.period && { periodo: args.period }) } },
          include: { matricula: { include: { materia: true } } },
          orderBy: [{ matricula: { materia: { codigo: "asc" } } }, { tipo: "asc" }],
        });

        const valores = notas.map((n) => Number(n.valor));
        const promedio = valores.length ? valores.reduce((a, b) => a + b, 0) / valores.length : 0;

        return {
          studentName: estudiante.nombre,
          average: promedio.toFixed(2),
          grade: notas.map((n) => ({
            courseCode: n.matricula.materia.codigo,
            courseName: n.matricula.materia.nombre,
            period: n.matricula.periodo,
            type: n.tipo,
            value: Number(n.valor).toFixed(2),
          })),
        };
      },
    },
  },
};

const servidorHttp = http.createServer((_req, res) => res.writeHead(404).end());

servidorHttp.listen(PUERTO, () => {
  const servidorSoap = soap.listen(servidorHttp, "/soap/academic", servicio, wsdl);

  // WS-Security: se valida el UsernameToken que viene en el Header del Envelope.
  servidorSoap.authenticate = (seguridad: { UsernameToken?: { Username?: unknown; Password?: unknown } }) => {
    const token = seguridad?.UsernameToken;
    const texto = (v: unknown) => (typeof v === "string" ? v : String((v as { $value?: string })?.$value ?? ""));
    return Boolean(token) && iguales(texto(token?.Username), USUARIO) && iguales(texto(token?.Password), CLAVE);
  };

  servidorSoap.log = (tipo: string, datos: unknown) => {
    if (tipo === "received" || tipo === "replied") console.log(`[soap] ${tipo}`, String(datos).slice(0, 200));
  };

  console.log(`[soap] servicio escuchando en http://localhost:${PUERTO}/soap/academic?wsdl`);
});

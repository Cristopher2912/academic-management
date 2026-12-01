/**
 * Academic SOAP service — Sarith Chamorro.
 * Implements GetGrades from academic.wsdl using PostgreSQL grades.
 * Authenticates service credentials from .env with WS-Security UsernameToken headers.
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
  /* without .env */
}

const PORT = Number(process.env.SOAP_PORT ?? 8001);
const USER = process.env.SOAP_USER ?? "service-academic";
const PASSWORD = process.env.SOAP_PASSWORD ?? "key-demo-soap";
const prisma = new PrismaClient();
const wsdl = fs.readFileSync(path.join(__dirname, "academic.wsdl"), "utf8");

const equal = (a: string, b: string) =>
  a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));

// Implementation: Service → Port → Operation (matching WSDL names).
const service = {
  AcademicService: {
    AcademicPort: {
      async GetGrades(args: { studentEmail?: string; period?: string }) {
        const email = String(args.studentEmail ?? "").trim().toLowerCase();
        if (!email) throw { Fault: { faultcode: "soap:Client", faultstring: "studentEmail is required" } };

        const student = await prisma.user.findUnique({ where: { email }, select: { id: true, name: true, role: true } });
        if (!student || student.role !== "STUDENT") {
          throw { Fault: { faultcode: "soap:Client", faultstring: "Student not found" } };
        }

        const grades = await prisma.grade.findMany({
          where: { enrollment: { studentId: student.id, ...(args.period && { period: args.period }) } },
          include: { enrollment: { include: { course: true } } },
          orderBy: [{ enrollment: { course: { code: "asc" } } }, { type: "asc" }],
        });

        const values = grades.map((n) => Number(n.value));
        const average = values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0;

        return {
          studentName: student.name,
          average: average.toFixed(2),
          grade: grades.map((n) => ({
            courseCode: n.enrollment.course.code,
            courseName: n.enrollment.course.name,
            period: n.enrollment.period,
            type: n.type,
            value: Number(n.value).toFixed(2),
          })),
        };
      },
    },
  },
};

const httpServer = http.createServer((_req, res) => res.writeHead(404).end());

httpServer.listen(PORT, () => {
  const soapServer = soap.listen(httpServer, "/soap/academic", service, wsdl);

  // WS-Security: validate the UsernameToken from the envelope header.
  soapServer.authenticate = (security: { UsernameToken?: { Username?: unknown; Password?: unknown } }) => {
    const token = security?.UsernameToken;
    const text = (v: unknown) => (typeof v === "string" ? v : String((v as { $value?: string })?.$value ?? ""));
    return Boolean(token) && equal(text(token?.Username), USER) && equal(text(token?.Password), PASSWORD);
  };

  soapServer.log = (type: string, data: unknown) => {
    if (type === "received" || type === "replied") console.log(`[soap] ${type}`, String(data).slice(0, 200));
  };

  console.log(`[soap] service listening at http://localhost:${PORT}/soap/academic?wsdl`);
});

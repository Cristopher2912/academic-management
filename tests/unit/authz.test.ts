// MON-03 / A01: autorización en el servidor (se simulan la sesión y la base de datos).
import { beforeEach, describe, expect, it, vi } from "vitest";

const sesion = vi.hoisted(() => ({ actual: null as null | { user: { id: string; rol: string; name: string; email: string } } }));
const dbFalsa = vi.hoisted(() => ({
  matricula: { findFirst: vi.fn() },
  materia: { findUnique: vi.fn() },
}));

vi.mock("@/auth", () => ({ auth: vi.fn(async () => sesion.actual) }));
vi.mock("@/lib/db", () => ({ db: dbFalsa }));

import { puedeVerEstudiante, requireDocenteDeMateria, requireRole } from "@/server/authz";

const como = (id: string, rol: string) => (sesion.actual = { user: { id, rol, name: id, email: `${id}@uce.edu.ec` } });

beforeEach(() => {
  sesion.actual = null;
  vi.clearAllMocks();
});

describe("Autorización", () => {
  it("sin sesión responde 401", async () => {
    await expect(requireRole("ADMIN")).rejects.toMatchObject({ status: 401 });
  });
  it("un estudiante no pasa requireRole('ADMIN') → 403", async () => {
    como("est1", "ESTUDIANTE");
    await expect(requireRole("ADMIN")).rejects.toMatchObject({ status: 403 });
  });
  it("un estudiante solo puede ver sus propios datos", async () => {
    const u = { id: "est1", rol: "ESTUDIANTE" as const, nombre: "", email: "" };
    expect(await puedeVerEstudiante(u, "est1")).toBe(true);
    expect(await puedeVerEstudiante(u, "est2")).toBe(false);
  });
  it("un docente ve a un estudiante solo si está en una de sus materias", async () => {
    const d = { id: "doc1", rol: "DOCENTE" as const, nombre: "", email: "" };
    dbFalsa.matricula.findFirst.mockResolvedValueOnce(null);
    expect(await puedeVerEstudiante(d, "est9")).toBe(false);
    dbFalsa.matricula.findFirst.mockResolvedValueOnce({ id: "m1" });
    expect(await puedeVerEstudiante(d, "est1")).toBe(true);
  });
  it("un docente no puede gestionar una materia de otro docente → 403", async () => {
    como("doc1", "DOCENTE");
    dbFalsa.materia.findUnique.mockResolvedValueOnce({ docenteId: "doc2" });
    await expect(requireDocenteDeMateria("mat1")).rejects.toMatchObject({ status: 403 });
  });
  it("una materia inexistente también responde 403 (no revela qué ids existen)", async () => {
    como("doc1", "DOCENTE");
    dbFalsa.materia.findUnique.mockResolvedValueOnce(null);
    await expect(requireDocenteDeMateria("no-existe")).rejects.toMatchObject({ status: 403 });
  });
});

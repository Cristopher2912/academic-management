// MON-01: la validación del servidor rechaza datos inválidos.
import { describe, expect, it } from "vitest";
import { notaRegistrarSchema } from "@/lib/validation/notas";
import { usuarioCrearSchema } from "@/lib/validation/usuarios";
import { asistenciaRegistrarSchema } from "@/lib/validation/asistencia";
import { loginSchema } from "@/lib/validation/auth";
import { listadoSchema } from "@/lib/validation/comunes";

describe("Validación de notas", () => {
  const base = { matriculaId: "cm123abc", tipo: "PARCIAL1" };

  it("acepta una nota válida con dos decimales", () => {
    expect(notaRegistrarSchema.parse({ ...base, valor: "8.75" }).valor).toBe(8.75);
  });
  it.each([-1, 10.01, 15])("rechaza la nota fuera de rango %s", (valor) => {
    expect(notaRegistrarSchema.safeParse({ ...base, valor }).success).toBe(false);
  });
  it("rechaza más de dos decimales", () => {
    expect(notaRegistrarSchema.safeParse({ ...base, valor: 8.123 }).success).toBe(false);
  });
  it("rechaza un tipo de nota que no existe", () => {
    expect(notaRegistrarSchema.safeParse({ ...base, tipo: "EXTRA", valor: 9 }).success).toBe(false);
  });
  it("rechaza identificadores con caracteres de inyección", () => {
    expect(notaRegistrarSchema.safeParse({ ...base, matriculaId: "1' OR '1'='1", valor: 9 }).success).toBe(false);
  });
});

describe("Validación de usuarios y login", () => {
  it("exige contraseña con letras y números", () => {
    const r = usuarioCrearSchema.safeParse({ nombre: "Ana", email: "ana@uce.edu.ec", password: "soloLetras", rol: "ESTUDIANTE" });
    expect(r.success).toBe(false);
  });
  it("normaliza el correo a minúsculas", () => {
    expect(loginSchema.parse({ email: "  JPerez@UCE.edu.ec ", password: "Uce2026*Demo" }).email).toBe("jperez@uce.edu.ec");
  });
  it("rechaza un rol inexistente (no se puede auto-asignar SUPERADMIN)", () => {
    const r = usuarioCrearSchema.safeParse({ nombre: "Ana", email: "ana@uce.edu.ec", password: "Clave1234", rol: "SUPERADMIN" });
    expect(r.success).toBe(false);
  });
});

describe("Validación de asistencia y paginación", () => {
  it("rechaza una fecha con formato inválido", () => {
    const r = asistenciaRegistrarSchema.safeParse({ materiaId: "cm1", fecha: "05/10/2026", registros: [{ matriculaId: "cm2", estado: "PRESENTE" }] });
    expect(r.success).toBe(false);
  });
  it("limita pageSize a 50 (evita pedir toda la base de una vez)", () => {
    expect(listadoSchema.safeParse({ pageSize: "1000" }).success).toBe(false);
  });
});

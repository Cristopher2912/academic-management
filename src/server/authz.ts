/**
 * Autorización en el servidor – Responsable: Kevin Tenorio (RF-02, MON-03, OWASP A01)
 *
 * Principios:
 * 1. Denegar por defecto: si no hay una regla que permita, se responde 403.
 * 2. Se verifica en CADA route handler, server action y resolver, no solo en las páginas.
 * 3. Además del rol, se verifica la PROPIEDAD del dato (un estudiante solo ve lo suyo,
 *    un docente solo gestiona sus materias).
 */
import type { Rol } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { errores } from "@/lib/errors";

export type UsuarioSesion = { id: string; rol: Rol; nombre: string; email: string };

/** Usuario de la sesión actual o null. */
export async function obtenerUsuario(): Promise<UsuarioSesion | null> {
  const sesion = await auth();
  const u = sesion?.user;
  if (!u?.id || !u.rol) return null;
  return { id: u.id, rol: u.rol, nombre: u.name ?? "", email: u.email ?? "" };
}

/** Exige sesión iniciada (401 si no hay). */
export async function requireUser(): Promise<UsuarioSesion> {
  const usuario = await obtenerUsuario();
  if (!usuario) throw errores.noAutenticado();
  return usuario;
}

/** Exige uno de los roles indicados (403 si no lo tiene). */
export async function requireRole(...roles: Rol[]): Promise<UsuarioSesion> {
  const usuario = await requireUser();
  if (!roles.includes(usuario.rol)) throw errores.prohibido();
  return usuario;
}

/** ¿Puede este usuario ver los datos académicos de ese estudiante? */
export async function puedeVerEstudiante(usuario: UsuarioSesion, estudianteId: string): Promise<boolean> {
  if (usuario.rol === "ADMIN") return true;
  if (usuario.rol === "ESTUDIANTE") return usuario.id === estudianteId;
  // Docente: solo si el estudiante está matriculado en alguna de sus materias.
  const matricula = await db.matricula.findFirst({
    where: { estudianteId, materia: { docenteId: usuario.id } },
    select: { id: true },
  });
  return matricula !== null;
}

/** Exige acceso a los datos de un estudiante (dueño, su docente o admin). */
export async function requireAccesoEstudiante(estudianteId: string): Promise<UsuarioSesion> {
  const usuario = await requireUser();
  if (!(await puedeVerEstudiante(usuario, estudianteId))) throw errores.prohibido();
  return usuario;
}

/** Exige que el usuario sea el DOCENTE que dicta esa materia (registrar notas y asistencia). */
export async function requireDocenteDeMateria(materiaId: string): Promise<UsuarioSesion> {
  const usuario = await requireRole("DOCENTE");
  const materia = await db.materia.findUnique({ where: { id: materiaId }, select: { docenteId: true } });
  // Si la materia no existe también se responde 403: no se revela qué ids existen.
  if (!materia || materia.docenteId !== usuario.id) throw errores.prohibido();
  return usuario;
}

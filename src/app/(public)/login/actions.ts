"use server";
/**
 * Server Action de inicio de sesión – Responsable: Kevin Tenorio
 * 1. Valida los datos con Zod en el servidor (MON-01).
 * 2. Limita a 5 intentos por minuto por IP (MON-02, OWASP A07: fuerza bruta).
 * 3. Llama a Auth.js; si falla, devuelve un mensaje genérico.
 */
import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { signIn, signOut } from "@/auth";
import { loginSchema } from "@/lib/validation/auth";
import { ipDeCabeceras, limitar } from "@/server/rate-limit";

export type EstadoLogin = { error?: string };

export async function iniciarSesion(_previo: EstadoLogin, formData: FormData): Promise<EstadoLogin> {
  const datos = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!datos.success) return { error: "Ingresa un correo válido y una contraseña de al menos 8 caracteres." };

  const ip = ipDeCabeceras(await headers());
  const limite = limitar(`login:${ip}`, 5, 60_000);
  if (!limite.permitido) {
    return { error: `Demasiados intentos. Espera ${limite.reintentarEn} segundos e inténtalo de nuevo.` };
  }

  try {
    // Si es correcto, Auth.js crea la cookie de sesión y redirige (lanza una redirección interna).
    await signIn("credentials", { ...datos.data, redirectTo: "/dashboard" });
    return {};
  } catch (error) {
    if (error instanceof AuthError) return { error: "Correo o contraseña incorrectos." };
    throw error; // la redirección de éxito debe propagarse
  }
}

export async function cerrarSesion() {
  await signOut({ redirectTo: "/login" });
}

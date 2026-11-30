"use server";
/**
 * Server Action de inicio de sesión – Responsable: Kevin Tenorio
 * 1. Valida los datos con Zod en el servidor (MON-01).
 * 2. Limita a 5 intentos FALLIDOS por minuto por IP (MON-02, OWASP A07: fuerza bruta).
 *    Solo se cuentan los fallos: un usuario que entra bien no gasta intentos.
 * 3. Llama a Auth.js; si falla, devuelve un mensaje genérico.
 */
import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { signIn, signOut } from "@/auth";
import { loginSchema } from "@/lib/validation/auth";
import { consultarLimite, ipDeCabeceras } from "@/server/rate-limit";

export type EstadoLogin = { error?: string };

const MAX_FALLOS = 5;

export async function iniciarSesion(_previo: EstadoLogin, formData: FormData): Promise<EstadoLogin> {
  const datos = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!datos.success) return { error: "Ingresa un correo válido y una contraseña de al menos 8 caracteres." };

  const clave = `login:${ipDeCabeceras(await headers())}`;
  const estado = consultarLimite(clave, MAX_FALLOS);
  if (estado.bloqueado) {
    return { error: `Demasiados intentos. Espera ${estado.reintentarEn} segundos e inténtalo de nuevo.` };
  }

  try {
    // Si es correcto, Auth.js crea la cookie de sesión y redirige (lanza una redirección interna).
    await signIn("credentials", { ...datos.data, redirectTo: "/dashboard" });
    return {};
  } catch (error) {
    if (error instanceof AuthError) {
      // authorize() registra el fallo también cuando se invoca por el callback HTTP.
      return { error: "Correo o contraseña incorrectos." };
    }
    throw error; // la redirección de éxito debe propagarse
  }
}

export async function cerrarSesion() {
  await signOut({ redirectTo: "/login" });
}

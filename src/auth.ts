/**
 * Autenticación con Auth.js v5 – Responsable: Kevin Tenorio (RF-01, MON-02)
 *
 * - Credenciales (correo + contraseña) validadas con Zod.
 * - Contraseñas comparadas con bcrypt; en la BD solo existe el hash.
 * - Mensaje de error único: no revela si el correo existe.
 */
import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { authConfig } from "./auth.config";
import { db } from "@/lib/db";
import { loginSchema } from "@/lib/validation/auth";
import { consultarLimite, ipDeCabeceras, limitar } from "@/server/rate-limit";

// Hash de relleno: si el correo no existe se compara igual contra él,
// así la respuesta tarda lo mismo y no se puede adivinar qué correos existen.
const HASH_DE_RELLENO = bcrypt.hashSync("usuario-inexistente", 10);

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: {
        email: { label: "Correo", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials, request) {
        // Se aplica también al callback HTTP de Auth.js, no solo al formulario.
        const clave = `login:${ipDeCabeceras(request.headers)}`;
        if (consultarLimite(clave, 5).bloqueado) return null;
        const datos = loginSchema.safeParse(credentials);
        if (!datos.success) {
          limitar(clave, 5, 60_000);
          return null;
        }

        const usuario = await db.user.findUnique({ where: { email: datos.data.email } });
        const coincide = await bcrypt.compare(datos.data.password, usuario?.passwordHash ?? HASH_DE_RELLENO);
        if (!usuario || !coincide || !usuario.activo) {
          limitar(clave, 5, 60_000);
          return null;
        }

        return { id: usuario.id, name: usuario.nombre, email: usuario.email, rol: usuario.rol };
      },
    }),
  ],
});

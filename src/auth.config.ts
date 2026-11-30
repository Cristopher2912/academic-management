/**
 * Configuración de Auth.js compartida por proxy.ts y auth.ts – Responsable: Kevin Tenorio
 *
 * Aquí NO se importa la base de datos: esta parte también la usa el proxy
 * (antes "middleware"), que se ejecuta antes de cada petición.
 */
import type { NextAuthConfig } from "next-auth";
import type { Rol } from "@prisma/client";

// Rutas protegidas y roles que pueden entrar (RF-02, MON-03). Todo lo no listado es público.
const reglas: { prefijo: string; roles: Rol[] }[] = [
  { prefijo: "/admin", roles: ["ADMIN"] },
  { prefijo: "/docente", roles: ["DOCENTE"] },
  { prefijo: "/estudiante", roles: ["ESTUDIANTE"] },
  { prefijo: "/dashboard", roles: ["ADMIN", "DOCENTE", "ESTUDIANTE"] },
];

export const authConfig = {
  pages: { signIn: "/login" },
  // Sesión en un JWT cifrado dentro de una cookie HttpOnly, Secure (en HTTPS) y SameSite=Lax.
  // Expira a la hora (MON-02). En cada inicio de sesión se emite un token nuevo.
  session: { strategy: "jwt", maxAge: 60 * 60 },
  callbacks: {
    // Se ejecuta en el proxy: decide si la petición puede pasar.
    authorized({ auth, request: { nextUrl } }) {
      const regla = reglas.find((r) => nextUrl.pathname === r.prefijo || nextUrl.pathname.startsWith(`${r.prefijo}/`));
      if (!regla) return true; // ruta pública
      const usuario = auth?.user;
      if (!usuario) return false; // sin sesión → Auth.js redirige a /login
      if (!regla.roles.includes(usuario.rol)) {
        // Con sesión pero sin permiso: se deniega y se envía al dashboard.
        return Response.redirect(new URL("/dashboard?denegado=1", nextUrl));
      }
      return true;
    },
    // Guarda id y rol en el token al iniciar sesión.
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.rol = user.rol;
      }
      return token;
    },
    // Expone id y rol en la sesión que leen los componentes y la API.
    session({ session, token }) {
      if (typeof token.id === "string") session.user.id = token.id;
      if (token.rol === "ADMIN" || token.rol === "DOCENTE" || token.rol === "ESTUDIANTE") {
        session.user.rol = token.rol;
      }
      return session;
    },
  },
  providers: [], // el proveedor de credenciales se agrega en auth.ts (necesita la BD)
} satisfies NextAuthConfig;

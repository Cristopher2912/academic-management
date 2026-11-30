# Autenticación, autorización y seguridad

**Responsable:** Kevin Tenorio
**Archivos:** `src/auth.ts`, `src/auth.config.ts`, `src/proxy.ts`, `src/server/authz.ts`, `src/server/security.ts`,
`src/server/rate-limit.ts`, `src/lib/errors.ts`, `src/app/(public)/login/*`, `next.config.ts`

## 1. Cómo funciona el inicio de sesión (RF-01)

```mermaid
sequenceDiagram
    participant N as Navegador
    participant A as Server Action iniciarSesion
    participant J as Auth.js
    participant B as PostgreSQL
    N->>A: correo + contraseña (formulario)
    A->>A: Zod valida (MON-01) y rate limit 5/min por IP
    A->>J: signIn("credentials")
    J->>B: buscar usuario por correo (Prisma, parametrizado)
    J->>J: bcrypt.compare(contraseña, hash)
    alt correcto
        J-->>N: cookie de sesión HttpOnly + redirige a /dashboard
    else incorrecto
        J-->>A: AuthError
        A-->>N: "Correo o contraseña incorrectos" (mensaje genérico)
    end
```

- **Sesión:** JWT cifrado dentro de una cookie `HttpOnly` (JavaScript no la puede leer), `Secure` en HTTPS y
  `SameSite=Lax` (no viaja en peticiones de otros sitios). Expira en 1 hora. En cada inicio de sesión se emite un token
  nuevo (rotación).
- **Contraseñas:** solo se guarda el hash bcrypt (coste 12). Si el correo no existe, se compara igual contra un hash de
  relleno para que el tiempo de respuesta no revele qué correos existen.
- **Cerrar sesión:** `cerrarSesion()` elimina la cookie y redirige a `/login`.

## 2. Autorización en dos capas (RF-02, MON-03)

1. **`src/proxy.ts`** (en Next.js 16 reemplaza a `middleware.ts`): antes de cargar una página revisa la sesión y el rol.
   Sin sesión → `/login`. Rol incorrecto → `/dashboard?denegado=1`.
2. **`src/server/authz.ts`**: cada route handler, server action y resolver de GraphQL vuelve a verificar. Es la barrera
   real, porque la API se puede llamar sin pasar por las páginas.

| Función | Qué exige |
| --- | --- |
| `requireUser()` | Sesión iniciada (si no, 401) |
| `requireRole("ADMIN")` | Rol indicado (si no, 403) |
| `requireAccesoEstudiante(id)` | Ser ese estudiante, su docente o admin (si no, 403) |
| `requireDocenteDeMateria(id)` | Ser el docente que dicta esa materia (si no, 403) |

Si una materia no existe también se responde 403, para no revelar qué identificadores existen.

## 3. Controles mínimos MON-01 a MON-08

| Código | Control | Dónde está | Categoría OWASP 2025 |
| --- | --- | --- | --- |
| MON-01 | Validación en servidor con Zod | `src/lib/validation/*`, cada route handler | A05 Injection, A06 Insecure Design |
| MON-02 | Credenciales y sesión seguras, rate limit | `auth.ts`, `auth.config.ts`, `rate-limit.ts` | A07 Authentication Failures, A04 Cryptographic Failures |
| MON-03 | Denegación efectiva | `proxy.ts`, `authz.ts` | A01 Broken Access Control |
| MON-04 | Consultas parametrizadas | Prisma en todo el backend | A05 Injection |
| MON-05 | Secretos fuera del código, datos privados protegidos | `.env` (en `.gitignore`), `.env.example`, `Cache-Control: no-store` | A02 Security Misconfiguration, A04 |
| MON-06 | Errores sin detalles internos | `src/lib/errors.ts`, `src/app/error.tsx` | A10 Mishandling of Exceptional Conditions |
| MON-07 | CSP, HSTS, cookies, CORS, CSRF | `next.config.ts`, `security.ts`, cookies de Auth.js | A02, A05 (XSS), A01 |
| MON-08 | Revisión de dependencias | `npm audit`, `.github/dependabot.yml`, `package-lock.json` | A03 Software Supply Chain Failures |

## 4. Cabeceras de seguridad (`next.config.ts`)

| Cabecera | Para qué |
| --- | --- |
| `Content-Security-Policy` | Solo se cargan scripts, estilos y conexiones del propio sitio; bloquea iframes externos (`frame-ancestors 'none'`). |
| `Strict-Transport-Security` | El navegador usa solo HTTPS durante 2 años. |
| `X-Content-Type-Options: nosniff` | El navegador no adivina tipos de archivo. |
| `Referrer-Policy` | No se envía la URL completa a otros sitios. |
| `X-Frame-Options: DENY` | Evita clickjacking en navegadores antiguos. |
| `poweredByHeader: false` | No se anuncia que el servidor es Next.js. |

**Limitación documentada:** la CSP permite `'unsafe-inline'` porque Next.js inyecta scripts de hidratación y Emotion
(Chakra/MUI) inyecta estilos. La versión más estricta usa un *nonce* por petición generado en `proxy.ts`.

## 5. CSRF y CORS (MON-07)

- **CSRF:** las cookies son `SameSite=Lax` y `verificarOrigen(req)` rechaza con 403 cualquier POST/PATCH/DELETE cuyo
  `Origin` no esté en `ALLOWED_ORIGINS`. Auth.js además usa su propio token CSRF en sus endpoints.
- **CORS:** la API privada solo responde con `Access-Control-Allow-Origin` a orígenes de `ALLOWED_ORIGINS`. La única
  API abierta (`/api/public/materias`, para el módulo Jamstack) es de solo lectura, sin cookies y sin datos personales.

## 6. Rate limit (MON-02)

5 intentos de inicio de sesión por minuto por IP. Está en memoria, así que funciona por instancia del servidor; en
producción con varias instancias se usaría Redis con la misma función `limitar()`.

## 7. Preguntas probables en la defensa

- **¿Por qué validar en el servidor si el formulario ya valida?** Porque cualquiera puede llamar a la API con `curl` o
  Postman y saltarse el navegador.
- **¿Qué pasa si un estudiante cambia el id en la URL?** `requireAccesoEstudiante` compara el id con su sesión y
  responde 403 (OWASP A01).
- **¿Por qué HttpOnly?** Si hubiera un XSS, el script no podría robar la cookie de sesión.
- **¿Qué es SameSite=Lax?** El navegador no envía la cookie en peticiones POST iniciadas desde otro sitio: así se
  previene CSRF.
- **¿Por qué el mismo mensaje de error en el login?** Para no confirmar si un correo existe (enumeración de usuarios).
- **¿Qué es fail closed (A10)?** Si algo falla al verificar permisos, se deniega; nunca se deja pasar por defecto.

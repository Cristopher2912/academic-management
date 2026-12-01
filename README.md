# Sistema de Gestión Académica – UCE

Aplicación web para que **administradores, docentes y estudiantes** gestionen materias, matrículas, notas, asistencia y
notificaciones. Proyecto de Programación Web (7.º semestre, Ingeniería en Sistemas de Información, UCE).

**Integrantes:** Cristopher Alquinga · Sarith Chamorro · Milisen Narváez · Kevin Tenorio

La especificación completa está en [`PROYECTO.md`](./PROYECTO.md).

## Tecnologías

Next.js 16 (App Router) · React 19 · TypeScript · PostgreSQL + Prisma · Auth.js · Tailwind CSS v4 · TanStack Query ·
Zustand · React Hook Form + Zod · Formik · Chakra UI · Material UI · GraphQL Yoga · WebSocket (ws) · gRPC · SOAP

## Requisitos

- Node.js 20.9 o superior (recomendado 22 LTS)
- PostgreSQL 16: en la nube (Neon o Supabase, gratis) o en local con Docker

## Instalación

```bash
git clone --branch cristopher/renderizado https://github.com/Cristopher2912/gestion-academica.git
cd gestion-academica
npm ci
cp .env.example .env        # en Windows: copy .env.example .env
```

Completar `.env`: `DATABASE_URL` y secretos propios para `AUTH_SECRET`,
`WS_INTERNAL_SECRET`, `WS_TOKEN_SECRET` y `WEBHOOK_SECRET`. Generar cada secreto
con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`.
No publicar `.env`. Gemini es opcional; sin clave se usa el análisis por reglas.

La rama `cristopher/renderizado` contiene la entrega ejecutable integrada.
Los paquetes originales 2 a 5 están incorporados como soporte y sus correcciones
de compatibilidad están identificadas en Git. No se crearon commits en nombre
de otros integrantes. `main` conserva la base hasta revisar los Pull Requests.

Base de datos local con Docker (opcional):

```bash
docker compose up -d
```

Crear las tablas y cargar datos de prueba:

```bash
npx prisma migrate deploy
npm run db:seed
```

Levantar la aplicación:

```bash
npm run dev          # http://localhost:3000
npm run ws:dev       # servidor WebSocket (otra terminal)
```

Para demostrar SSG e ISR, usar `npm run build` y luego `npm start`, con PostgreSQL
disponible durante el build. Iniciar también `npm run ws:dev` para la campana.
Si se cambia el puerto, actualizar `AUTH_URL`, `NEXT_PUBLIC_APP_URL` y
`ALLOWED_ORIGINS` en `.env`; el servidor debe iniciarse con ese mismo puerto.

## Verificación de la entrega

```bash
npm run lint
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
```

La suite E2E compila e inicia una instancia nueva de **producción**, en el origen
de `AUTH_URL` (3000 con el `.env.example`), para comprobar también SSG e ISR.
Mantener ese puerto libre y la base
de prueba disponible; el WebSocket debe estar iniciado en otra terminal. Utilizar
una base de pruebas: los flujos crean anuncios y actualizan notas de demostración.
`E2E_BASE_URL` permite escoger otro puerto local; `E2E_SERVER_COMMAND` permite
indicar el comando de arranque cuando la compilación ya está preparada.

En PowerShell, por ejemplo: `$env:E2E_BASE_URL="http://localhost:3200"` y luego
`npm run test:e2e`, manteniendo las URLs de `.env` en ese mismo origen.

La evidencia está en [docs/verificacion-cristopher.md](docs/verificacion-cristopher.md).
La guía de exposición está en [docs/defensa-cristopher.md](docs/defensa-cristopher.md).

## Jamstack

Con la aplicación principal funcionando:

```bash
cd jamstack
npm ci
npm run build
npm run preview
```

La API se busca en `http://localhost:3000` por defecto. Para otro puerto, definir
`API_URL` antes del build (PowerShell: `$env:API_URL="http://localhost:3200"`).
`preview` sirve el directorio estático `out/` en el puerto 3002.

## Scripts

| Script | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` / `npm start` | Compilación y ejecución en producción |
| `npm run lint` / `npm run typecheck` | Revisión de código y de tipos |
| `npm test` / `npm run test:e2e` | Pruebas unitarias (Vitest) y end-to-end (Playwright) |
| `npm run db:migrate` / `npm run db:seed` / `npm run db:studio` | Migraciones, datos de prueba y explorador de la BD |
| `npm run ws:dev` | Servidor WebSocket |
| `npm run grpc:demo` / `npm run soap:demo` | Demostraciones de gRPC y SOAP |
| `npm run webhook:simular` | Envía un evento de webhook firmado de prueba |

## Usuarios de prueba

Contraseña de todos (solo para pruebas): valor de `SEED_PASSWORD` en `.env` (por defecto `Uce2026*Demo`).

| Rol | Correo |
| --- | --- |
| Administrador | `admin@uce.edu.ec` |
| Docente | `mfernandez@uce.edu.ec` |
| Estudiante | `jperez@uce.edu.ec` |

La lista completa está en [`docs/base-de-datos.md`](./docs/base-de-datos.md).

## Flujo de trabajo con Git

1. `git checkout main && git pull`
2. `git checkout -b <nombre>/<tema>` (ejemplo: `sarith/api-rest`)
3. Commits pequeños: `feat:`, `fix:`, `docs:`, `test:`
4. `git push -u origin <rama>` y abrir un Pull Request; otro integrante lo revisa antes del merge.

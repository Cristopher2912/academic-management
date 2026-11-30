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
git clone <url-del-repositorio>
cd gestion-academica
npm install
cp .env.example .env        # en Windows: copy .env.example .env
```

Completar `.env` (como mínimo `DATABASE_URL` y `AUTH_SECRET`).

Base de datos local con Docker (opcional):

```bash
docker compose up -d
```

Crear las tablas y cargar datos de prueba:

```bash
npm run db:migrate
npm run db:seed
```

Levantar la aplicación:

```bash
npm run dev          # http://localhost:3000
npm run ws:dev       # servidor WebSocket (otra terminal)
```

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

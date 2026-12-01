# Academic Management

A database-backed academic application for administrators, teachers and students at the **Central University of Ecuador**. Built for seventh-semester Web Programming, taught by Ing. Juan Pablo Guevara (20-point group assignment).

**Team:** Cristopher Alquinga · Sarith Chamorro · Milisen Narváez · Kevin Tenorio.

[Project specification](PROJECT.md) · [Cristopher's defense guide](docs/christopher-defense.md) · [Verification record](docs/verification.md) · [REST contract](docs/openapi.yaml)

## Stack

Next.js 16 App Router, React 19, TypeScript, Tailwind CSS v4, PostgreSQL 16, Prisma, Auth.js, TanStack Query, Zustand, React Hook Form with Zod, Formik with Yup, isolated Chakra UI and Material UI demos, GraphQL Yoga, WebSocket, gRPC and SOAP.

## Install and run

Requirements: Node.js 20.12 or later and a reachable PostgreSQL database. Use a dedicated demonstration database: seeding resets its data.

```bash
git clone https://github.com/Cristopher2912/academic-management.git
cd academic-management
npm ci
```

Copy `.env.example` to `.env` (`Copy-Item .env.example .env` in PowerShell). Set `DATABASE_URL` and generate separate secrets for `AUTH_SECRET`, `WS_INTERNAL_SECRET`, `WS_TOKEN_SECRET` and `WEBHOOK_SECRET`:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

`.env` is ignored by Git. The Gemini key is optional; without it, the AI demo uses a clearly identified rules-based fallback. Set the documented service credentials when demonstrating gRPC or SOAP.

For local PostgreSQL, optionally run `docker compose up -d`; use the connection values from `.env.example`. For a fresh database, apply the committed migration, generate the Prisma client and seed:

```bash
npm run db:generate
npm run db:deploy
npm run db:seed
```

Start the app and WebSocket server in separate terminals:

```bash
npm run dev
npm run ws:dev
```

The default app origin is `http://localhost:3000`. If changing ports, keep `AUTH_URL`, `NEXT_PUBLIC_APP_URL`, `ALLOWED_ORIGINS` and the server port consistent. Keep WebSocket URLs and ports consistent as well.

To demonstrate production SSG and ISR, run `npm run build`, then `npm start`; PostgreSQL must be reachable during the build. Run the WebSocket server alongside it for live notifications.

## Test users

All seeded accounts use `SEED_PASSWORD` from `.env` (default `Uce2026*Demo`). These are local test-only credentials, unsuitable for a public deployment.

| Role | Email |
| --- | --- |
| ADMIN | `admin@uce.edu.ec` |
| TEACHER | `mfernandez@uce.edu.ec` |
| STUDENT | `jperez@uce.edu.ec` |

[Database documentation](docs/database.md) includes the seed inventory and relationships.

## Scripts and verification

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript checks |
| `npm test` / `npm run test:e2e` | Vitest / Playwright |
| `npm run db:generate` | Generate the Prisma client |
| `npm run db:deploy` | Apply committed migrations to a fresh or existing database |
| `npm run db:migrate` | Create development migrations after schema changes |
| `npm run db:seed` / `npm run db:studio` | Reset demonstration data / inspect the database |
| `npm run ws:dev` | WebSocket process |
| `npm run grpc:demo` / `npm run soap:demo` | Independent communication demos |
| `npm run webhook:simulate` | Signed, repeated and invalid webhook examples |

```bash
npm run lint
npm run typecheck
npm test
npx playwright install chromium
npm run test:e2e
```

Playwright builds and starts a fresh production instance, using `E2E_BASE_URL` or `AUTH_URL`. Keep that port free, PostgreSQL available and WebSocket running. Tests create announcements and change demonstration grades, so use the dedicated test database. Set `E2E_SERVER_COMMAND` only when deliberately using an already prepared production build. An alternate local origin can be selected in PowerShell with `$env:E2E_BASE_URL="http://localhost:3200"`; match the `.env` origins and start command.

English release: lint, TypeScript, production build, 29 unit tests, 28 production browser tests and Jamstack export passed. See [verification.md](docs/verification.md).

## Jamstack

With the main app and public API running:

```bash
cd jamstack
npm ci
npm run build
npm run preview
```

`API_URL` defaults to `http://localhost:3000`; set it before building to use another origin (PowerShell: `$env:API_URL="http://localhost:3200"`). The exported `out/` directory is served at `http://localhost:3002` and can be hosted on a static CDN. See [rendering.md](docs/rendering.md).

## Repository and deployment

The English repository is [Cristopher2912/academic-management](https://github.com/Cristopher2912/academic-management). `main` is the integrated release; `christopher/frontend-rendering` identifies Cristopher's frontend work. Original history is backed up locally; English commits use the real contributor identity, without fabricated teammate authorship.

For later changes, branch from current `main`, make small English commits (`feat:`, `fix:`, `docs:`, `test:`), push and request a teammate's review. Review and the individual defense are human deliverables.

Deployment targets are Vercel for Next.js, Neon or Supabase for PostgreSQL, and a long-running host such as Render for WebSocket. Configure production HTTPS/WSS origins and private secrets in the hosting environment. `npm run vercel-build` generates Prisma, applies migrations and builds the app. Remote deployment is separate from local verification; no remote deployment is claimed here.

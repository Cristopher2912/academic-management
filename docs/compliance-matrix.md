# Compliance matrix

| Requirement | Implementation | Location in the code | Verifiable evidence | Owner |
| --- | --- | --- | --- | --- |
| RF-01 Authentication | Auth.js v5 with credentials, bcrypt, 1 h session, logout | `src/auth.ts`, `src/app/(public)/login/` | P-16, P-17 | Kevin |
| RF-02 Authorization | 3 roles (`ADMIN`, `TEACHER`, `STUDENT`) | `src/auth.config.ts`, `src/proxy.ts`, `src/server/authz.ts` | P-06 to P-10 | Kevin |
| RF-03 CRUD (≥3 related entities) | Users, Courses, Enrollments, Grades, Attendance | `src/app/api/*`, `src/components/app/admin/` | Admin panel; P-18 | Sarith / Cristopher |
| RF-04 Forms | React Hook Form + Zod, Formik demo, errors and toasts | `src/components/forms/`, `src/app/(app)/demo/formik/` | P-18, P-19 | Milisen |
| RF-05 Search, filters and pagination | `q`, filters by role/course/period, `page`/`pageSize` on the server; debounce | `src/app/api/*/route.ts`, `src/lib/query/hooks.ts` | P-20 | Sarith / Cristopher |
| RF-06 Dashboard | Average, attendance, courses, students, metrics per course | `src/app/(app)/dashboard/`, `src/server/services/dashboard.ts` | Dashboard per role | Cristopher |
| RF-07 Communication | REST API + WebSocket notification when a grade is published | `ws-server/`, `src/lib/ws-client.ts` | P-24 | Sarith / Cristopher |
| RF-08 Responsive | Mobile-first, responsive tables/cards, bottom navigation | `src/components/ui/` | P-22; `docs/evidence/` screenshots | Milisen |
| RF-09 Persistence | PostgreSQL + Prisma | `prisma/schema.prisma`, `docs/database.md` | Prisma Studio / seed | Sarith |
| RF-10 Errors | `error.tsx`, `not-found.tsx`, `HttpError`, retries, network messages | `src/lib/errors.ts`, `src/app/error.tsx` | P-05, P-13 | Kevin / Milisen |
| U1 TanStack Query | Queries, mutations, loading/error, invalidation, prefetch + HydrationBoundary | `src/lib/query/hooks.ts` | SSR/CSR views | Cristopher |
| U1 Tailwind CSS | `@theme` tokens, responsive utilities | `src/app/globals.css` | Entire interface | Milisen |
| U1 Zustand | Global store (theme, period, sidebar) used across components | `src/stores/` | Period/theme persistence | Cristopher / Milisen |
| U1 React Hook Form | Forms with Zod schema validation | `src/components/forms/` | P-18, P-19 | Milisen |
| U1 Formik | Additional form + practical comparison | `src/app/(app)/demo/formik/`, `docs/form-comparison.md` | Form comparison demo | Milisen |
| U1 Chakra UI | Isolated demo (Field, Dialog) | `src/app/(app)/demo/chakra/` | `/demo/chakra` | Milisen |
| U1 Material UI | Reports module with custom theme | `src/app/(app)/demo/mui/` | `/demo/mui` | Milisen |
| U2 SSR | Student grades, dashboard | `src/app/(app)/` | `docs/rendering.md` | Cristopher |
| U2 SSG | Careers catalog and detail pages | `src/app/(public)/` | `docs/rendering.md` | Cristopher |
| U2 ISR | Announcements (revalidation + tag invalidation) | `src/app/(public)/`, `src/app/api/` | P-25 | Cristopher |
| U2 CSR | Administration panel | `src/components/app/admin/` | `docs/rendering.md` | Cristopher |
| U2 Jamstack | Static export `output: "export"` + public API | `jamstack/`, `src/app/api/public/` | `jamstack/out/` | Cristopher |
| U3 REST | REST endpoints + OpenAPI spec + Postman collection | `src/app/api/`, `docs/openapi.yaml`, `docs/postman/` | `docs/communication.md` | Sarith |
| U3 WebSocket | `ws` server with token, origin, heartbeat, reconnection | `ws-server/`, `src/lib/ws-client.ts` | P-24 | Sarith |
| U3 Webhook | HMAC receiver, 5 min window, idempotency | `src/app/api/webhooks/email/` | P-14, `npm run webhook:simulate` | Sarith |
| U3 GraphQL | GraphQL endpoint with depth limit and fragment validation | `src/server/graphql/`, `src/app/api/graphql/` | `docs/graphql-examples.md` | Sarith |
| U3 gRPC | Services, `.proto` contracts, unary + streaming | `services/grpc/` | `npm run grpc:demo` | Sarith |
| U3 SOAP | `GetGrades` + WSDL + WS-Security | `services/soap/` | `npm run soap:demo` | Sarith |
| U4 MON-01 to MON-08 | Mapped to OWASP Top 10:2025 | `docs/owasp-matrix.md`, `docs/security.md` | P-01 to P-16, P-23 | Kevin |
| U5 Responsive / Mobile-first | Responsive layouts and components | `docs/ux-design.md`, `src/components/ui/` | `docs/evidence/` | Milisen |
| U5 Minimalism | Clear hierarchy and navigation | Layouts and pages | `docs/ux-design.md` | Milisen |
| U5 Persistent dark mode | Zustand `persist` + theme toggle | `src/components/ui/` | P-21 | Milisen |
| U5 Microinteractions | Skeletons, spinners, toasts, transitions | `src/components/ui/` | UI feedback | Milisen |
| U5 Accessibility | WCAG 2.2 AA | `docs/ux-design.md` | P-27 | Milisen |
| U5 Design system | Design tokens + reusable UI components | `src/app/globals.css`, `src/components/ui/` | `docs/ux-design.md` | Milisen |
| U5 AI | Performance comment, rule-based fallback, documented limitations | `src/app/(app)/demo/ai/` | `/demo/ai` | Milisen |
| Repository | GitHub, commits per member, README, `.env.example` | Root | Commit history | Everyone |
| Tests and CI | Vitest, Playwright, GitHub Actions, Dependabot | `tests/`, `.github/workflows/ci.yml`, `.github/dependabot.yml` | `docs/test-evidence.md` | Kevin |
| Deployment | Vercel + Neon + Render / reproducible local setup | `docs/deployment.md`, `render.yaml` | Deployment guide | Kevin |
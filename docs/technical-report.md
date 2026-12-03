# Technical report – Academic Management System

**Universidad Central del Ecuador · Web Programming · 7th semester**
**Team members:** Cristopher Alquinga · Sarith Chamorro · Milisen Narváez · Kevin Tenorio
**Instructor:** Ing. Juan Pablo Guevara, MSc. · **Period:** 2026-2027

## 1. Problem

Universities often manage grades, attendance and notices across disconnected spreadsheets and emails: students do not see
their results on time, teachers duplicate administrative work and there is no audit trail of grade changes. A web
platform was developed so that **students, teachers and administrators** can view academic information, manage grades,
record attendance and receive real-time notifications, from desktop or mobile devices, with security, accessibility,
performance and scalability.

## 2. Requirements

- **Functional:** RF-01 to RF-10 of the assignment (authentication, 3 roles, CRUD of related entities, forms with
  validation, search/filters/pagination, dashboard, event-based communication, responsive UI, real persistence and error
  handling). Detail and evidence in `docs/compliance-matrix.md`.
- **Non-functional:** OWASP Top 10:2025 (MON-01 to MON-08), WCAG 2.2 AA, responsive performance on mobile devices,
  and independent scaling of the web app, API and real-time WebSocket server.

## 3. Architecture

Flow: Mobile/desktop browsers and the Jamstack CDN site interact with Next.js 16 (App Router) and the real-time WebSocket server, backed by PostgreSQL, an email/SMS webhook provider, an AI service, and independent gRPC and SOAP modules.

"Teacher publishes a grade" flow: (1) the form (React Hook Form + Zod) sends a grade mutation to the API; (2) the API validates,
verifies that the teacher is assigned to that course and persists the grade and audit record in a database transaction; (3) it creates the notification and triggers
the WebSocket server; (4) the student's browser receives the real-time message, shows a toast and TanStack Query refreshes their grades;
(5) the notification provider confirms delivery via an HMAC-signed webhook.

## 4. Data model

Relational schema in PostgreSQL managed with Prisma (`prisma/schema.prisma`), covering users, programs/careers, courses, enrollments,
grades, attendance, notifications, announcements, grade audit records and processed webhook events. Entity–relationship diagram and design decisions are documented in `docs/database.md`.

## 5. Technologies and decisions

| Area | Decision | Justification |
| --- | --- | --- |
| Framework | Next.js 16 App Router | Allows choosing the rendering strategy per route; Server Components reduce client JavaScript |
| Server state | TanStack Query v5 | Caching, invalidation after mutations, retries, prefetch with hydration |
| Global client state | Zustand v5 | Lightweight global state (theme, period, sidebar) without Redux boilerplate |
| Forms | React Hook Form + Zod | Minimal re-renders on large forms; shared validation schemas across client and server |
| Styles | Tailwind CSS v4 + custom UI components | Design tokens, minimal CSS bundle, full accessibility control |
| Chakra UI / MUI / Formik | Comparative modules | Isolated demos required by the assignment without polluting the core bundle |
| Persistence | PostgreSQL + Prisma | Relational integrity, parameterized queries, versioned migrations |
| Authentication | Auth.js v5 (JWT in HttpOnly cookie) | Industry-standard session handling with encrypted cookies and CSRF protection |
| Rendering | SSG, ISR, SSR, CSR and Jamstack static export | Optimal speed for public pages and per-request freshness for private views (`docs/rendering.md`) |
| Communication | REST, GraphQL, WebSocket, Webhook, gRPC and SOAP | Each protocol applied to its corresponding integration pattern (`docs/communication.md`) |
| Deployment | Vercel + Neon + Render | Free-tier hosting; WebSocket server runs as a persistent Node.js process (`docs/deployment.md`) |

## 6. Security

Controls MON-01 to MON-08 are mapped to the OWASP Top 10:2025 in `docs/owasp-matrix.md` and detailed in `docs/security.md`. Key safeguards:
server-side authorization with resource ownership checks (A01), hardened security headers and configuration (A02),
automated dependency auditing in CI with Dependabot (A03), parameterized Prisma queries (A05), transactional audit trails for grade updates (A08/A09)
and fail-closed error handling without leaking stack traces (A10).

## 7. UI/UX

Mobile-first layout, design system with tokens, persistent dark mode, microinteractions, WCAG 2.2 AA accessibility and an
AI assistant with documented limitations. See `docs/ux-design.md`.

## 8. Tests and CI

- **Unit (Vitest):** validation, webhook signature, rate limiting, error handling, GraphQL depth limits, WebSocket client and authorization (`npm test`, 8 suites / 49 tests).
- **End-to-end (Playwright):** functional flows, rendering strategies and security tests (403, 400, injection, headers, cookies, brute force).
- **CI (GitHub Actions):** lint, unit tests, `npm audit`, build, typecheck and E2E suite against PostgreSQL on every pull request (`.github/workflows/ci.yml`).
- Cases, audit output and corrective actions are recorded in `docs/test-evidence.md`.

## 9. Conclusions

1. Separating state by ownership (TanStack Query for server data, Zustand for UI preferences) simplified the codebase and avoided stale data.
2. Choosing the rendering strategy per route improved performance on public pages (SSG/ISR) while keeping private views fresh and protected (SSR/CSR).
3. Combining REST, WebSockets, signed webhooks, GraphQL, gRPC and SOAP demonstrated how different communication patterns fit specific architectural needs.
4. Effective security relies on enforcing role and ownership checks on the server for every operation rather than hiding UI controls.
5. A token-based design system with accessible primitives ensured consistent dark mode and WCAG 2.2 AA compliance across all user roles.

## 10. Limitations and future work

- Rate limiting uses an in-memory store per instance; multi-instance production deployments should use Redis.
- External email/SMS delivery is simulated via a local signed webhook script (`npm run webhook:simulate`).
- Content Security Policy currently allows `'unsafe-inline'`; future hardening can adopt per-request nonces.
- **Deployment:** the application is delivered as runnable locally (README instructions) with a cloud PostgreSQL database on Neon. A full remote deployment was not performed because the WebSocket server needs an always-on host and Render's free plan sleeps after 15 minutes of inactivity, which would break the live notifications during the demonstration. The deployment steps for Vercel, Render and Neon are documented in `docs/deployment.md`.
- Future enhancements: PDF report exports, coordinator role workflows and multi-instance WebSocket scaling with Redis Pub/Sub.

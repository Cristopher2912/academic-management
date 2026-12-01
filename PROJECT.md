# Academic Management — project specification

This is the group specification for seventh-semester Web Programming at the **Central University of Ecuador**, taught by **Ing. Juan Pablo Guevara**, worth **20 points**. Read this specification before changing the project. Build a working database-backed application rather than static screens or fabricated server data.

## Responsibilities and original schedule

| Contributor | Responsibility | Main areas |
| --- | --- | --- |
| Cristopher Alquinga | Architecture and frontend, packages 1 and 6 | Public/private layouts, dashboard, administration, query integration, Zustand, rendering, `jamstack/` |
| Milisen Narváez | UI/UX and forms | `src/components/ui`, forms, demos, `globals.css` |
| Sarith Chamorro | Backend and integrations | `prisma/`, REST, domain services, GraphQL, WebSocket, webhook, gRPC, SOAP |
| Kevin Tenorio | Authentication, security, tests and DevOps | Auth.js, `proxy.ts`, security headers, `tests/`, `.github/` |

Original assignment schedule: package 1 on Monday, November 30, 2026 (morning); package 6 on Tuesday, December 1, 2026 (morning), after packages 1–5; group presentation on Wednesday, December 2, 2026. These are the supplied assignment dates.

Integration support does not transfer authorship or certify that a teammate's individual work or defense is complete.

## Required stack and structure

- Next.js 16 App Router, TypeScript, React 19, PostgreSQL and Prisma. Use Prisma or parameterized `$queryRaw`; never concatenate SQL.
- Auth.js credentials with bcrypt, a one-hour session, HttpOnly cookie, Secure over HTTPS and SameSite=Lax.
- Tailwind CSS v4 tokens in `@theme`, shared client/server Zod validation.
- TanStack Query v5 and Zustand v5 with `persist`. Keep server data in Query and UI preferences in Zustand.
- React Hook Form with `@hookform/resolvers/zod`; Formik with Yup only in the comparison module.
- Chakra UI v3 and Material UI isolated to `/demo/chakra` and `/demo/mui`.
- GraphQL Yoga, `ws`, `@grpc/grpc-js`, `@grpc/proto-loader` and Node SOAP.
- Vitest unit tests and Playwright E2E tests. Deployment targets: Vercel web, Neon/Supabase PostgreSQL, Render WebSocket; local Docker alternative.
- PWA is excluded. Do not commit secrets or substitute fake data for database persistence.

```text
prisma/                       schema, migration, seed
src/app/(public)/             home, login, degree-programs, announcements
src/app/(app)/                dashboard, admin, student/grades, teacher/*, demo/*
src/app/api/                  REST, GraphQL, webhook
src/components/               UI, forms and feature components
src/lib/                      database client, query, validation, errors, WS client
src/server/                   authorization, domain services, security
src/stores/ui-store.ts         persisted interface state
src/auth.ts, src/proxy.ts      authentication and page access
ws-server/                    independent WebSocket server
services/grpc/, services/soap/ independent integration demos
jamstack/                     static exported API consumer
tests/unit/, tests/e2e/        automated checks
docs/                         technical documentation and evidence
```

## Data model and role rules

| Model | Required data or relationship |
| --- | --- |
| `User` | `id`, `name`, unique `email`, `passwordHash`, `role`, `active`, timestamps |
| `Course` | Unique `code`, `name`, `credits`, `semester`, `teacherId`, optional `degreeProgramId` |
| `Enrollment` | `studentId`, `courseId`, `period`; unique student/course/period |
| `Grade` | `enrollmentId`, `type` (`MIDTERM1`, `MIDTERM2`, `FINAL`), Decimal 0–10 `value`, `recordedById`, `updatedAt`; unique enrollment/type |
| `Attendance` | `enrollmentId`, `date`, `state` (`PRESENT`, `ABSENT`, `LATE`) |
| `DegreeProgram` | Public catalog data, `slug`, `name`, `description`, `durationSemesters`, `modality` |
| `Notification` | `userId`, `title`, `message`, `read`, `deliveryStatus` (`PENDING`, `DELIVERED`, `FAILED`), `createdAt` |
| `Announcement` | `title`, `content`, `publishedAt`; ISR source |
| `GradeAudit` | Grade/user reference, previous/new value, action and date; append-only history |
| `WebhookEvent` | Unique provider event `id`, `type`, `receivedAt`; retry idempotency |

Seed requirements: one administrator, three teachers, twenty students, six courses and realistic enrollments, grades and attendance. Passwords are for testing only.

| Action | ADMIN | TEACHER | STUDENT |
| --- | --- | --- | --- |
| Manage users, courses and enrollments | Yes | No | No |
| Publish announcements | Yes | No | No |
| Record/edit grades and attendance | No | Own courses only | No |
| Read grades and attendance | All | Own courses only | Own records only |

Enforce authorization on the server in every route handler, Server Action and GraphQL resolver. Deny by default and use generic 403 responses.

## Functional requirements

| Code | Requirement |
| --- | --- |
| RF-01 | Auth.js sign-in/sign-out, secure session, new token on sign-in, one-hour expiration |
| RF-02 | Three roles and ownership rules from the table above |
| RF-03 | Related user/course/enrollment/grade management with full applicable CRUD |
| RF-04 | Zod forms, accessible validation errors, success/error toasts |
| RF-05 | `/admin` text search, role/course/period filters and server pagination |
| RF-06 | `/dashboard` overall average, attendance percentage, student count and grades by course chart |
| RF-07 | REST consumption and live WebSocket notification when a grade is published |
| RF-08 | Responsive mobile cards, tablet and desktop layouts |
| RF-09 | PostgreSQL persistence for all academic records |
| RF-10 | `error.tsx`, `not-found.tsx`, visible Query errors, retries and network feedback |

## Unit 1: libraries

Use at least two `useQuery` calls and one `useMutation` with `invalidateQueries`, visible loading/errors, and one server prefetch with `HydrationBoundary`. Tailwind must have substantial responsive use. Zustand persists theme, period and sidebar state and is consumed by at least three components; period belongs in each period-dependent query key. Do not duplicate server data in Zustand.

Provide grade and attendance forms using React Hook Form and shared Zod schemas. `/demo/formik` compares identical profile forms with Formik/Yup and RHF/Zod. Measure renders with React DevTools Profiler, bundle size, component lines and validation behavior; record actual results in [form-comparison.md](docs/form-comparison.md). Measurements remain Milisen's pending task until recorded. Chakra demo uses three or four components, including Field, Dialog and Button; MUI demo provides a report table and institutional `createTheme`.

## Unit 2: rendering

| Route | Strategy and evidence |
| --- | --- |
| `/degree-programs`, `/degree-programs/[slug]` | SSG with `generateStaticParams`; show build timestamp |
| `/announcements` | ISR, `revalidate = 60` and announcement-tag invalidation when publishing; show generation timestamp |
| `/student/grades` | Private dynamic SSR using session/cookies; per-request timestamp and Query prefetch |
| `/admin` | Browser Query requests for interactive CSR tables; inspect Network |
| `jamstack/` | `output: "export"`, consumes `/api/public/courses`; deployable `out/` |

Explain generation time/location, updating, React and Query hydration, and App Router versus Pages Router equivalents (`getServerSideProps`, `getStaticProps`) in [rendering.md](docs/rendering.md). Verify SSG/ISR in production mode.

## Unit 3: communication

- REST: `/api/users`, `/api/courses`, `/api/enrollments`, `/api/grades`, `/api/attendance`, `/api/notifications`, `/api/announcements`, `/api/public/courses`. Use correct HTTP codes and private `Cache-Control: private, no-store`; contract in [openapi.yaml](docs/openapi.yaml).
- GraphQL: `/api/graphql`, `studentGrades(studentId, period)` query and `recordGrade(enrollmentId, type, value)` mutation, shared REST authorization and depth limit 5.
- WebSocket: independent port 8080 by default, short-lived signed handshake token, origin and payload checks, per-student delivery, toast and unread counter, reconnect backoff and polling fallback.
- Webhook: `POST /api/webhooks/email`, HMAC-SHA256 `x-signature`, constant-time comparison, timestamp within five minutes, `WebhookEvent` idempotency, quick 200 acknowledgement, notification delivery update. `scripts/simulate-webhook.ts` demonstrates valid, duplicate and invalid events.
- gRPC: `services/grpc/notifications.proto`, unary `SendNotice`, server-streaming `WatchDelivery`, independent grades client and notification server; `npm run grpc:demo`.
- SOAP: `GetGrades` service with `services/soap/academic.wsdl`, runnable client `npm run soap:demo`. Explain Envelope/Header/Body, operations, messages, binding and endpoint in [communication.md](docs/communication.md).

## Unit 4: security

| Code | Required control | Location or evidence |
| --- | --- | --- |
| MON-01 | Server Zod validation | Shared schemas and every input boundary |
| MON-02 | bcrypt cost 12, login limit 5 failed attempts/minute/IP, secure session | Auth.js, login and rate limiter |
| MON-03 | Role and ownership checks, generic 403 | `src/server/authz.ts` |
| MON-04 | Parameterized database access, no unsafe HTML rendering | Prisma and UI |
| MON-05 | Ignored `.env`, no public secret variables or personal data in URLs/logs | Environment/configuration review |
| MON-06 | Generic client errors, internal details only in protected server logs | `src/lib/errors.ts` |
| MON-07 | CSP/HSTS/nosniff/referrer headers, known-origin CORS, Auth.js CSRF and mutation Origin checks | `next.config.ts`, security helpers |
| MON-08 | Document dependency review, Dependabot and lockfile | `npm audit`, `.github/dependabot.yml` |

Map controls to OWASP Top 10:2025 categories and evidence in [security.md](docs/security.md). Required negative cases: another student's grades → 403, another teacher's course update → 403, invalid payload → 400, brute-force login → 429, invalid webhook signature → 401, SQL-injection search treated as literal text.

## Unit 5: UI/UX

Mobile-first at 360 px, bottom mobile navigation and desktop sidebar; clear hierarchy with at most two main actions per screen; persisted dark mode; loading skeletons, submission feedback, disabled pending controls and reduced-motion support. Target WCAG 2.2 AA: 4.5:1 text contrast, labels, `aria-invalid`, alerts, visible focus, skip link and at least 24 px targets (44 px design target). Share tokens and Button/Input/Select/Card/Table/Alert/Badge/Modal/Toast components.

`/demo/ai` generates a student performance comment using Gemini when configured, otherwise rules. Label the source (`ai` or `rules`), document fallibility, do not assign grades automatically, and do not send identifying personal data to the provider. See [ux-design.md](docs/ux-design.md).

## Technical documentation and delivery coverage

The documentation set must cover problem, requirements, architecture, ER model, stack, decisions, tests and conclusions; requirement-to-file-to-evidence mapping; OWASP mapping; test cases/results/incidents; and Mermaid diagrams. These topics are distributed across this specification, [database.md](docs/database.md), [communication.md](docs/communication.md), [rendering.md](docs/rendering.md), [security.md](docs/security.md) and [verification.md](docs/verification.md).

| Package | Deliverable | Implementation / review route |
| --- | --- | --- |
| 1 | Repository and app foundation | `package.json`, lockfile, TypeScript/ESLint/Tailwind config, `.env.example`, layouts and README |
| 6 | Admin panel and Query | `src/components/app/admin/`, `src/lib/query/`; search/filter/pagination/CRUD |
| 6 | Dashboard and private grades | `/dashboard`, `/student/grades`, server dashboard/student-grade services |
| 6 | Persisted UI state | `src/stores/ui-store.ts`, navigation, theme and period controls |
| 6 | Live notifications | Notification bell, `src/lib/ws-client.ts`, notification API, `ws-server/` |
| 6 | SSG/ISR/SSR/CSR evidence | Rendering badges, production rendering E2E, [rendering.md](docs/rendering.md) |
| 6 | Jamstack export | `jamstack/`, `/api/public/courses`, `out/` build |
| 1 + 6 | Handoff and defense | README, [defense guide](docs/christopher-defense.md), [verification](docs/verification.md) |

This maps implementation scope; completion of automated English checks, peer review, measurements and the human presentation is recorded separately and honestly.

## Working rules

Use the assigned branch, small descriptive English commits and English code comments. Run lint, type checking and relevant tests before claiming completion. Respect contributor boundaries unless the authorized task requires integration changes. Never fabricate teammate commit authorship. Preserve proper people names. Final repository: `https://github.com/Cristopher2912/academic-management`; integrated `main` and `christopher/frontend-rendering` branch.

# Cristopher Alquinga — defense guide

## Responsibility and scope

My responsibilities are the project foundation (package 1) and integrated frontend (package 6): Next.js, TypeScript, Tailwind and ESLint setup; public/private layouts; home, dashboard, administration and student grades; period selection; notification bell; rendering demonstrations; and an independent Jamstack mini-site.

Sarith's work provides the database/backend and integrations. Milisen owns the UI system and forms. Kevin owns authentication, security and final tests. My frontend consumes and integrates those contributions; integration fixes do not imply teammate authorship of my commits.

Original schedule: package 1, Monday November 30, 2026 morning; package 6, Tuesday December 1, 2026 morning, after packages 1–5; group presentation, Wednesday December 2, 2026. The repository account is `Cristopher2912`; the contributor's name remains **Cristopher Alquinga**.

## Files to recognize

| File / directory | Explanation |
| --- | --- |
| `package.json`, `package-lock.json` | Commands, dependencies and exact resolved versions |
| `src/app/layout.tsx` | Root structure, English document language and skip link |
| `src/app/providers.tsx` | Query and shared interactive providers |
| `src/app/globals.css` | Tailwind tokens and shared visual rules |
| `src/app/(app)/layout.tsx` | Session, role navigation, period and notification area |
| `src/lib/query/hooks.ts` | Paginated queries, debounced search, mutations and invalidation |
| `src/components/app/admin/` | Administrator tabs and operations |
| `src/server/services/dashboard.ts` | Database-backed indicators |
| `src/server/services/student-grades.ts` | Query/serialization for private SSR grades |
| `src/stores/ui-store.ts` | Persisted theme, period and sidebar preferences |
| `jamstack/` | Static API-consuming mini-site |

## Package delivery checklist

| Package | Demonstrate | Evidence to review |
| --- | --- | --- |
| 1 | Clone, environment setup, fresh PostgreSQL migration and seed | README, `.env.example`, Prisma migration, package scripts |
| 1 | Next.js/TypeScript/Tailwind/ESLint foundation and routes | Configurations and public/private layouts |
| 6 | Admin search, role/course/period filters, pagination and CRUD | Admin tabs, Query hooks and admin E2E |
| 6 | Dashboard average, attendance, student count and course chart | Dashboard service and page |
| 6 | Private student grades with prefetch | SSR page, `HydrationBoundary`, period-dependent query key |
| 6 | Persistent theme/period/navigation | Zustand store and responsive browser walkthrough |
| 6 | Live grade notification and read state | Teacher/student sessions, bell, WebSocket and fallback |
| 6 | SSG/ISR/SSR/CSR and Jamstack | Production timestamps, browser Network, static export |
| 1 + 6 | Reproducible delivery and defense | README, documentation and verification results |

The checklist identifies implementation and demonstration requirements. English-release checks passed and are recorded in [verification.md](verification.md). Peer approval and the individual presentation must be completed by the people responsible.

## Questions to answer

**What is App Router?** Next.js organizes routes under `app/`, with nested layouts and Server Components. Route groups `(app)` and `(public)` organize files without adding those group names to URLs.

**SSG, ISR, SSR and CSR?** SSG generates HTML during build; ISR caches and regenerates static content; SSR generates per request; CSR fetches and updates data in the browser. `"use client"` enables interactivity and can still receive initial server HTML.

**What is hydration?** React attaches client behavior to initial HTML. Query hydration separately transfers prefetched server data into the browser cache through `dehydrate()` and `HydrationBoundary`.

**Query versus Zustand?** Query manages server records, loading, errors and invalidation. Zustand stores browser preferences. The selected period must be included in relevant query keys; period changes also reset pagination.

**What happens after a mutation?** `useMutation` sends the operation; `invalidateQueries` refreshes affected lists. Pending controls and toasts make progress and results visible.

**Why dynamic private grades?** They depend on the authenticated student and must be current and access-controlled. Authorization remains enforced on the server even when the page hides unauthorized controls.

**What if notifications disconnect?** Saving a grade still succeeds; the client reconnects with backoff and can fall back to polling. Persisted notices remain available through the authenticated API.

## Live demonstration order

1. Start with production app, database and WebSocket available. Show responsive layout and persistent dark mode.
2. As ADMIN, show dashboard, tabs, search, filters, pagination and a reversible CRUD action.
3. As STUDENT, show `/student/grades`; refresh and explain the SSR timestamp and prefetched query cache.
4. Use separate teacher/student sessions: record a grade, receive the student's live notification and mark it read.
5. Show production `/degree-programs` retaining build time and `/announcements` updating after publication.
6. Show the Jamstack catalog, exported `out/` and its separate public API dependency.

Use dedicated test data. Rehearse the walkthrough personally; automated checks do not replace understanding or an individual defense. See [rendering.md](rendering.md), [communication.md](communication.md) and Sarith's [backend guide](defense-sarith.md) for ownership-specific explanations.

## Repository handoff

The English repository is [academic-management](https://github.com/Cristopher2912/academic-management), with integrated `main` and `christopher/frontend-rendering`. Original history is backed up locally. Keep real authorship, request teammate review for future changes and rerun relevant checks after integration. Do not claim peer approval, remote deployment or a completed human presentation without evidence.

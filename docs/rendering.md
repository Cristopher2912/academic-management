# Rendering architecture

**Owner:** Cristopher Alquinga.

## Generation and updating

| Route | Strategy | Generation / update | Source |
| --- | --- | --- | --- |
| `/degree-programs`, `/degree-programs/[slug]` | SSG | Build machine during `next build`; new build to update | `src/app/(public)/degree-programs/` |
| `/announcements` | ISR | Build, then regeneration after 60 seconds or announcement publication | `src/app/(public)/announcements/page.tsx` |
| `/student/grades` | SSR + prefetch | Server on each authenticated request | `src/app/(app)/student/grades/page.tsx` |
| `/dashboard` | SSR + CSR activity | Server indicators per request; browser activity query | `src/app/(app)/dashboard/page.tsx` |
| `/admin` | CSR data tables | Browser Query requests and mutation-driven refresh | `src/components/app/admin/` |
| `jamstack/` | Static export + browser API | Independent build creates `out/`; client can refresh availability | `jamstack/app/page.tsx` |

`RenderBadge` exposes strategy and generation time. Use `npm run build` followed by `npm start` to demonstrate production caching. Development regeneration is not SSG/ISR evidence. The database must be reachable during build.

```mermaid
flowchart LR
    DB[(PostgreSQL)] --> BUILD[Next.js build]
    BUILD --> SSG[Degree programs: SSG]
    BUILD --> ISR[Announcements: ISR]
    DB --> REGEN[ISR regeneration]
    REGEN --> ISR
    DB --> SSR[Private grades: SSR]
    DB --> API[REST API]
    API --> CSR[Admin browser queries]
    SSG --> HTML[Initial HTML]
    ISR --> HTML
    SSR --> HTML
    HTML --> CLIENT[Hydrated client components]
```

## Hydration and state

React hydrates client components by attaching interactive behavior to initial HTML. Server Components do not ship their own component JavaScript and do not hydrate. `"use client"` permits interactivity and does not itself prevent server prerendering. The admin table data demonstrates CSR because its Query calls run in the browser.

React hydration and Query cache hydration are related but distinct. The private grade page prefetches on the server, calls `dehydrate()` and provides a `HydrationBoundary`. Matching server/client query keys make the prefetched data available without an unnecessary initial request. Generation timestamps are computed on the server to avoid mismatched HTML; theme initialization runs before paint, with the intentional root hydration warning suppression.

| State | Tool | Example |
| --- | --- | --- |
| Local | React `useState` | Active tab, search input |
| Shared browser preferences | Zustand `persist` | Theme, selected period, sidebar |
| Server data | TanStack Query | Users, courses, grades, notifications |
| Form state | React Hook Form / Formik | Grade, attendance, profile inputs |

Period is part of period-dependent query keys. Changing it requests the corresponding data and resets pagination. Mutations invalidate affected queries. Debounced search waits 300 ms; `keepPreviousData` retains the current rows during pagination requests. Server records never belong in Zustand.

## App Router and Pages Router

| Strategy | App Router in this project | Pages Router equivalent |
| --- | --- | --- |
| SSG | Static Server Component, `generateStaticParams` | `getStaticProps`, `getStaticPaths` |
| ISR | `revalidate = 60`, tag invalidation | `getStaticProps` with `revalidate`, on-demand revalidation |
| SSR | Session/cookies and `force-dynamic` | `getServerSideProps` |
| CSR data | Client component and TanStack Query | Client query/effect |
| Layouts | Nested `layout.tsx` and route groups | `_app.tsx` plus explicit layouts |

Pages Router illustration only:

```tsx
export async function getServerSideProps(context) {
  const session = await getSession(context);
  return { props: { grades: await studentGrades(session.user.id, "2026-2") } };
}
```

Private grades are dynamic and role-scoped, with private/no-store API responses. They must not be shared as a public cached page. Static degree-program slugs are enumerated with `generateStaticParams`; unknown slugs return 404 when `dynamicParams` is false. ISR can serve a cached page while regenerating in the background; publication invalidation triggers updating without rebuilding the entire application.

## Production demo

1. Open `/degree-programs`; reload and show the unchanged build timestamp. Open a generated detail slug.
2. Open `/announcements`; publish an announcement in the admin panel and show the refreshed public content and generation time.
3. Sign in as a student; reload `/student/grades` and show the new per-request SSR time.
4. Sign in as admin; inspect browser Network requests for `/api/users` and `/api/courses`, then search, filter and paginate.
5. Run the Jamstack build below and show `out/` and the separate public API origin.

```bash
cd jamstack
npm ci
npm run build
npm run preview
```

Set `API_URL` before building when the main app uses a nondefault origin. PowerShell example: `$env:API_URL="http://localhost:3200"`. `preview` serves the export at port 3002. The catalog comes from `/api/public/courses`; its availability client can query that API again in the browser. The static files can be hosted by a CDN without a Next.js server for the mini-site. API availability remains a separate dependency.

English-release validation is recorded in [verification.md](verification.md).

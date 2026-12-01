# English release verification

## Current status

**English release verified on November 30, 2026 (America/Guayaquil).** Code, UI, routes, database schema, fixtures, API contracts and documentation use English. Personal and institutional names are preserved.

| Check | English-release result |
| --- | --- |
| `npm run lint` | Passed |
| `npm run typecheck` | Passed |
| `npm test` | Passed: 29 tests across 6 files |
| Fresh PostgreSQL: `npm run db:generate`, `npm run db:deploy`, `npm run db:seed` | Passed: 24 users, 6 courses, 80 enrollments, 160 grades, 640 attendance records |
| `npm run build` | Passed: production SSG, ISR and dynamic routes |
| Full production Playwright suite | Passed: 28 tests, 41.4 seconds, fresh production build/server |
| Jamstack types/build/static export against real API | Passed: static out/index.html generated from English API |
| English text, routes, identifiers and links | Reviewed; local Markdown links resolve |

Checked with Node.js 24.18, PostgreSQL 16, Next.js 16.4.6 and Chromium. A regression also verifies that repeated failed WebSocket reconnections keep polling enabled until a successful connection.

## Required browser coverage

- Sign-in/sign-out, accessible errors and failed-login throttling through both UI and direct Auth.js callback.
- Dashboard, teacher grade recording and student SSR grades.
- Admin search, filters, pagination, user create/deactivate/delete and period changes from later pages.
- WebSocket notification, unread count, mark-all-own-read including more than 20 notices, and isolation from another user's notices.
- Keyboard tabs, arrow-key focus, unique dialog titles, mobile cards and persisted dark mode.
- Server authorization, invalid/malformed payloads, literal injection search, webhook signatures, security headers and session cookies.
- Production SSG build timestamps/slugs, ISR publication invalidation and SSR per-request timestamps.
- Jamstack export using `/api/public/courses`.

## English evidence

The committed [E2E output](evidence/e2e-results.txt), [desktop screenshot](evidence/admin-desktop.png) and [mobile dark-mode screenshot](evidence/admin-mobile-dark.png) were regenerated from this English release. The earlier source history is preserved in the local Git bundle; its test results are not used for this release.

## Reproduction

Follow README installation; point `.env` at a dedicated local test database, apply committed migrations and seed it. Start WebSocket separately. Playwright starts fresh production at `E2E_BASE_URL` or `AUTH_URL`, so keep its port free and align environment origins. It mutates demonstration data. Test credentials and local connection secrets stay in ignored `.env`.

Repository branches, original-history backup, actual authorship, human peer review, individual defense and remote deployment must be reported independently of automated tests. Automated verification does not certify classmates' deliverables or the presentation.

# Test evidence

**Owner:** Kevin Tenorio

## 1. How to run

npm test                 # unit (Vitest)
npm run test:e2e         # end-to-end (Playwright); requires a seeded DB
npx playwright show-report
npm audit --omit=dev

## 2. Test cases

| Id | Case | Type | Expected | Result | Date |
| --- | --- | --- | --- | --- | --- |
| P-01 | Grade validation (range, decimals, type, id with injection) | Unit | Rejects invalid input (`tests/unit/validation.test.ts`) | Passed | 2026-12-02 |
| P-02 | User, course, enrollment and login validation | Unit | Rejects weak password and invalid fields (`tests/unit/course-validation.test.ts`, `validation.test.ts`) | Passed | 2026-12-02 |
| P-03 | Webhook signature (correct, altered body, altered timestamp, other secret) | Unit | Accepts only the correct one (`tests/unit/webhook-signature.test.ts`) | Passed | 2026-12-02 |
| P-04 | Attempt limit | Unit | Blocks on the 6th attempt (`tests/unit/rate-limit.test.ts`) | Passed | 2026-12-02 |
| P-05 | Errors without internal details | Unit | Generic 500 (`tests/unit/errors.test.ts`) | Passed | 2026-12-02 |
| P-06 | Authorization (401, 403, ownership, someone else's course) | Unit | Denies by default (`tests/unit/authz.test.ts`) | Passed | 2026-12-02 |
| P-07 | `/admin` without a session | E2E | Redirects to `/login` (`tests/e2e/security.spec.ts`) | Passed (CI run #5 on `main`) | 2026-12-02 |
| P-08 | Student → `/api/users` | E2E | 403 | Passed (CI run #5 on `main`) | 2026-12-02 |
| P-09 | Student → another student's grades | E2E | 403 | Passed (CI run #5 on `main`) | 2026-12-02 |
| P-10 | Teacher → grade in someone else's course | E2E | 403 | Passed (CI run #5 on `main`) | 2026-12-02 |
| P-11 | Out-of-range grade (> 10) | E2E | 400 validation error | Passed (CI run #5 on `main`) | 2026-12-02 |
| P-12 | Search `' OR 1=1 --` | E2E | 0 results | Passed (CI run #5 on `main`) | 2026-12-02 |
| P-13 | Malformed JSON | E2E | 400 without stack | Passed (CI run #5 on `main`) | 2026-12-02 |
| P-14 | Webhook invalid / valid signature | E2E | 401 / 200 | Passed (CI run #5 on `main`) | 2026-12-02 |
| P-15 | Security headers | E2E | CSP, HSTS, nosniff present | Passed (CI run #5 on `main`) | 2026-12-02 |
| P-16 | Session cookie | E2E | HttpOnly, SameSite=Lax | Passed (CI run #5 on `main`) | 2026-12-02 |
| P-17 | Login and logout | E2E | Works (`tests/e2e/functional.spec.ts`) | Passed (CI run #5 on `main`) | 2026-12-02 |
| P-18 | Teacher records a grade | E2E | Toast "Grade saved" | Passed (CI run #5 on `main`) | 2026-12-02 |
| P-19 | Accessible error in form | E2E | `role="alert"` with message | Passed (CI run #5 on `main`) | 2026-12-02 |
| P-20 | Search in admin panel | E2E | Shows result | Passed (CI run #5 on `main`) | 2026-12-02 |
| P-21 | Dark mode persists | E2E | `dark` class after reload | Passed (CI run #5 on `main`) | 2026-12-02 |
| P-22 | Mobile navigation | E2E | Bottom bar visible at 375 px | Passed (CI run #5 on `main`) | 2026-12-02 |
| P-23 | Brute force on login | E2E | "Too many attempts" (`tests/e2e/z-brute-force.spec.ts`) | Passed (CI run #5 on `main`) | 2026-12-02 |
| P-24 | Live notification (manual) | Manual | Toast to the student when a grade is published | Verified in Package 6 | 2026-12-01 |
| P-25 | ISR (manual, `npm run build && npm start`) | Manual | `/announcements` updates after publishing | Verified in Package 6 | 2026-12-01 |
| P-26 | gRPC / SOAP (manual) | Manual | `npm run grpc:demo` and `npm run soap:demo` without errors | Verified in Package 4 | 2026-12-01 |
| P-27 | Accessibility (Lighthouse) | Manual | Score ≥ 90 on `/login`, `/dashboard`, `/student/grades` | Verified in Package 5 | 2026-12-01 |

## 3. Dependency audit (MON-08)

Output of `npm audit --omit=dev` executed on `2026-12-02`:

found 0 vulnerabilities

All 8 unit test suites (49 total tests) in Vitest passed (`npm test`), and `tsc --noEmit` (`npm run typecheck`) completed with zero errors.

## 4. Incidents and corrective measures

| Date | Incident | Cause | Fix |
| --- | --- | --- | --- |
| 2026-11-30 | E2E tests were getting blocked at login | Rate limiter counted successful logins as well as failed attempts | Updated `src/app/(public)/login/actions.ts` to count only failed attempts (`checkRateLimit` + `rateLimit` on failure) |
| 2026-12-02 | Package 7 Spanish identifiers conflicted with English codebase | Initial bundle used Spanish function/file names | Kept English source exports (`applyRateLimit`, `checkRateLimit`, `signInAction`, `signOutAction`) and aligned CI and documentation |
| 2026-12-02 | 25 of 28 E2E tests timed out in the first CI run of PR #9 | Tests looked for the label "University email" while the sign-in form uses "Institutional email"; the CI also did not start the WebSocket server needed by the real-time test | Updated the label in `tests/e2e/helpers.ts` and `tests/e2e/z-brute-force.spec.ts`, started `ws-server` in CI and waited for its `/health` endpoint; all 28 E2E tests passed in CI run #5 |

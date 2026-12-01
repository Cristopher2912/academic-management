# Authentication, Authorization, and Security

**Owner:** Kevin Tenorio
**Files:** `src/auth.ts`, `src/auth.config.ts`, `src/proxy.ts`, `src/server/authz.ts`, `src/server/security.ts`,
`src/server/rate-limit.ts`, `src/lib/errors.ts`, `src/app/(public)/login/*`, `next.config.ts`

## 1. How Sign-In Works (RF-01)

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Server Action signInAction
    participant J as Auth.js
    participant D as PostgreSQL
    B->>A: email + password (form)
    A->>A: Zod validates (MON-01) and rate limit 5/min per IP
    A->>J: signIn("credentials")
    J->>D: find user by email (Prisma, parameterized)
    J->>J: bcrypt.compare(password, hash)
    alt valid
        J-->>B: HttpOnly session cookie + redirect to /dashboard
    else invalid
        J-->>A: AuthError
        A-->>B: "Invalid email or password." (generic message)
    end
```

- **Session:** Encrypted JWT inside an `HttpOnly` cookie (JavaScript cannot read it), `Secure` over HTTPS, and
  `SameSite=Lax` (not sent on cross-site requests). Expires in 1 hour. A new token is issued on every sign-in
  (rotation).
- **Passwords:** Only the bcrypt hash (cost 12) is stored. If the email does not exist, it still compares against a
  dummy hash so response timing does not reveal which emails exist.
- **Sign out:** `signOutAction()` clears the cookie and redirects to `/login`.

## 2. Two-Layer Authorization (RF-02, MON-03)

1. **`src/proxy.ts`** (in Next.js 16 replaces `middleware.ts`): checks session and role before rendering a page.
   No session → `/login`. Wrong role → `/dashboard?denied=1`.
2. **`src/server/authz.ts`**: every route handler, server action, and GraphQL resolver re-verifies permissions. This
   is the real security boundary, because the API can be called directly without visiting pages.

| Function | Requirement |
| --- | --- |
| `requireUser()` | Active session (otherwise 401) |
| `requireRole("ADMIN")` | Specified role (otherwise 403) |
| `requireStudentAccess(id)` | Must be that student, their teacher, or an admin (otherwise 403) |
| `requireCourseTeacher(id)` | Must be the teacher teaching that course (otherwise 403) |

If a course does not exist, 403 is also returned so valid IDs are not disclosed.

## 3. Baseline Controls MON-01 to MON-08

| Code | Control | Location | OWASP 2025 Category |
| --- | --- | --- | --- |
| MON-01 | Server-side validation with Zod | `src/lib/validation/*`, every route handler | A05 Injection, A06 Insecure Design |
| MON-02 | Secure credentials and sessions, rate limit | `auth.ts`, `auth.config.ts`, `rate-limit.ts` | A07 Authentication Failures, A04 Cryptographic Failures |
| MON-03 | Effective access denial | `proxy.ts`, `authz.ts` | A01 Broken Access Control |
| MON-04 | Parameterized queries | Prisma across the entire backend | A05 Injection |
| MON-05 | Secrets out of source code, private data protected | `.env` (in `.gitignore`), `.env.example`, `Cache-Control: no-store` | A02 Security Misconfiguration, A04 |
| MON-06 | Errors without internal details | `src/lib/errors.ts`, `src/app/error.tsx` | A10 Mishandling of Exceptional Conditions |
| MON-07 | CSP, HSTS, cookies, CORS, CSRF | `next.config.ts`, `security.ts`, Auth.js cookies | A02, A05 (XSS), A01 |
| MON-08 | Dependency auditing | `npm audit`, `.github/dependabot.yml`, `package-lock.json` | A03 Software Supply Chain Failures |

## 4. Security Headers (`next.config.ts`)

| Header | Purpose |
| --- | --- |
| `Content-Security-Policy` | Loads scripts, styles, and connections only from self; blocks external iframes (`frame-ancestors 'none'`). |
| `Strict-Transport-Security` | Forces browsers to use HTTPS only for 2 years. |
| `X-Content-Type-Options: nosniff` | Prevents browsers from MIME-sniffing file types. |
| `Referrer-Policy` | Prevents leaking full URLs to external sites. |
| `X-Frame-Options: DENY` | Prevents clickjacking in legacy browsers. |
| `poweredByHeader: false` | Avoids advertising that the server runs Next.js. |

**Documented limitation:** CSP allows `'unsafe-inline'` because Next.js injects hydration scripts and Emotion
(Chakra/MUI) injects styles. A stricter version uses a per-request *nonce* generated in `proxy.ts`.

## 5. CSRF and CORS (MON-07)

- **CSRF:** Cookies are `SameSite=Lax` and `verifyOrigin(req)` rejects with 403 any POST/PATCH/DELETE whose
  `Origin` is not in `ALLOWED_ORIGINS`. Auth.js also uses its own CSRF token on its endpoints.
- **CORS:** The private API only returns `Access-Control-Allow-Origin` for origins in `ALLOWED_ORIGINS`. The only
  open API (`/api/public/courses`, for the Jamstack module) is read-only, cookie-free, and exposes no personal data.

## 6. Rate Limit (MON-02)

5 sign-in attempts per minute per IP. Stored in memory, so it operates per server instance; in production across
multiple instances, Redis would be used with the same `rateLimit()` function.

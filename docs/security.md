# Authentication, authorization and security

**Owner:** Kevin Tenorio. Main files: `src/auth.ts`, `src/auth.config.ts`, `src/proxy.ts`, `src/server/authz.ts`, `src/server/security.ts`, `src/server/rate-limit.ts`, `src/lib/errors.ts`, login components and `next.config.ts`.

## Sign-in and session

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Sign-in action
    participant J as Auth.js
    participant D as PostgreSQL
    B->>A: Email and password
    A->>A: Validate input
    A->>J: signIn credentials
    J->>J: Apply failed-login limit
    J->>D: Parameterized email lookup
    J->>J: bcrypt comparison
    alt Valid credentials
        J-->>B: New HttpOnly session cookie; dashboard redirect
    else Invalid credentials
        J-->>B: Generic error
    end
```

The encrypted session JWT expires after one hour and a new token is issued at sign-in. The cookie is HttpOnly, Secure over HTTPS and SameSite=Lax. Sign-out clears the cookie. Passwords are bcrypt hashes with cost 12; a dummy hash comparison helps reduce account enumeration from timing differences. Failed login attempts are limited at the credentials boundary, including direct Auth.js callback calls.

## Authorization

`proxy.ts` protects page navigation; it is not the final API security boundary. Route handlers, Server Actions and GraphQL resolvers enforce role and record ownership again through `authz.ts`. Deny by default.

| Helper | Required access |
| --- | --- |
| `requireUser()` | Authenticated session, otherwise 401 |
| `requireRole("ADMIN")` | Required role, otherwise 403 |
| `requireStudentAccess(id)` | Same student, authorized teacher or admin |
| `requireCourseTeacher(id)` | Teacher assigned to that course |

In protected ownership checks, a generic 403 can conceal whether an inaccessible identifier exists. Students cannot read other students' grades; teachers cannot mutate another teacher's course grades.

## Control and OWASP mapping

| Code | Control / file | OWASP Top 10:2025 category | Verification |
| --- | --- | --- | --- |
| MON-01 | Shared server Zod validation, `src/lib/validation/` | A05 Injection, A06 Insecure Design | Invalid payload → 400 |
| MON-02 | Auth.js, bcrypt, rate limiter | A07 Authentication Failures, A04 Cryptographic Failures | Bad credentials, login throttling, session cookie checks |
| MON-03 | `proxy.ts`, `authz.ts`, service role filters | A01 Broken Access Control | Cross-student and cross-teacher attempts → 403 |
| MON-04 | Prisma parameterized database access | A05 Injection | Search payload treated as literal text |
| MON-05 | Ignored `.env`, private response caching | A02 Security Misconfiguration, A04 | Environment review, no-store checks |
| MON-06 | `src/lib/errors.ts`, generic error UI | A10 Mishandling of Exceptional Conditions | Malformed JSON/internal error boundary checks |
| MON-07 | `next.config.ts`, Origin/CORS checks, cookies | A02, A01, A05 | Header/origin/cookie tests |
| MON-08 | Lockfile, Dependabot, dependency review | A03 Software Supply Chain Failures | Record `npm audit` results and remediation |

English-release execution results are in [verification.md](verification.md); this mapping describes controls and required evidence, rather than certifying an exhaustive security audit.

## Browser and API controls

Headers include CSP, HSTS, `X-Content-Type-Options: nosniff`, Referrer-Policy and `X-Frame-Options: DENY`; `poweredByHeader` is disabled. Read the exact allowed sources in `next.config.ts`. CSP permits inline behavior needed by current hydration/style integration; request nonces and a tighter policy are future hardening, not claimed implemented controls.

Auth.js handles CSRF on its endpoints. Mutation Origin checks reject unapproved origins; CORS private access is restricted to `ALLOWED_ORIGINS`. SameSite=Lax reduces cross-site cookie use but is not a substitute for those checks. The public `/api/public/courses` catalog is read-only, cookie-free and excludes personal data.

The login limiter allows five failed attempts per minute per IP and is in memory. Multi-instance production would require a shared store such as Redis. Webhook signatures are HMAC-SHA256 with constant-time comparison, a five-minute replay window and event-ID idempotency. WebSocket uses a short-lived signed handshake token, allowed origins and message limits.

## Defense prompts

Server validation is mandatory because callers can bypass forms. HttpOnly prevents JavaScript from reading the session cookie; it does not eliminate XSS impact. Generic login errors reduce account enumeration. Fail-closed access means an error during permission checks does not grant access. Explain per-instance rate limiting and CSP limitations honestly.

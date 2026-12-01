# Defense Guide – Sarith Chamorro

**Role:** Backend and integrations (database, REST API, GraphQL, WebSocket, webhook, gRPC and SOAP)
**Reference docs:** [`database.md`](./database.md), [`communication.md`](./communication.md),
[`graphql-examples.md`](./graphql-examples.md), [`openapi.yaml`](./openapi.yaml) and the
[`postman/`](./postman/academic-management.postman_collection.json) collection

---

## 1. My part in 2 minutes (script)

> I built the backend: the part that stores the data and the part that connects the app with other systems.
>
> **Database.** We use PostgreSQL with Prisma. There is a single `User` model with a `role` field for admin, teacher and
> student. The central relation is `Enrollment` (enrollment), which links a student to a course in an academic term;
> grades and attendance hang from it. We added unique constraints so there are no duplicate enrollments or grades, the
> grade is a `Decimal(4,2)` to avoid rounding errors, and every grade change is stored in an audit table.
>
> **REST API.** It lives in `src/app/api` as Next.js route handlers. It provides CRUD for users, courses, enrollments,
> grades, attendance and announcements, with search, filters and pagination. Every route validates input with Zod,
> checks the session and the role on the server, and returns the right HTTP status without exposing internal errors.
>
> **Communication.** I used each mechanism where it makes sense: GraphQL to query grades choosing the fields; WebSocket
> to notify the student in real time when a grade is published; an HMAC-signed webhook so the email provider can confirm
> delivery, with idempotency for retries; gRPC between two microservices with a `.proto` contract; and a SOAP service
> with its WSDL for institutional systems.

---

## 2. Where everything is

| Topic | File | What to show |
| --- | --- | --- |
| Data model | `prisma/schema.prisma` | `@@unique` on `Enrollment` and `Grade`, `Decimal(4,2)`, `onDelete` |
| Migration | `prisma/migrations/20261130000100_init/` | The SQL Prisma generates |
| Seed data | `prisma/seed.ts` | Fixed seed (2026): always the same data |
| Single DB client | `src/lib/db.ts` | Singleton on `globalThis` |
| Validation | `src/lib/validation/*.ts` | `gradeValueSchema` (0–10, two decimals), `idSchema`, `listSchema` |
| Responses and pagination | `src/server/http.ts` | `Cache-Control: private, no-store`, `paginate`, `paginationMeta` |
| Grade logic | `src/server/services/grades.ts` | `recordGrade`: upsert + audit in one transaction + notification |
| REST CRUD | `src/app/api/*/route.ts` | `requireRole("ADMIN")`, role filter in `enrollments` and `grades` |
| GraphQL | `src/server/graphql/schema.ts`, `depth-limit.ts` | Query, Mutation and depth limit 5 |
| WebSocket | `ws-server/index.ts`, `src/lib/ws-client.ts` | Token in the handshake, `Origin`, ping/pong, reconnection |
| Notify | `src/server/notify.ts` | DB → WebSocket → provider; if the WS is down, the grade is still saved |
| Webhook | `src/app/api/webhooks/email/route.ts`, `src/server/webhook-signature.ts` | Signature, 5 minutes, `timingSafeEqual`, `WebhookEvent` |
| gRPC | `services/grpc/notifications.proto`, `server.ts`, `client.ts` | Unary + streaming, token in metadata, 3 s deadline |
| SOAP | `services/soap/academic.wsdl`, `server.ts` | `types`, `message`, `portType`, `binding`, `service` and the `Fault` |

---

## 3. Demo script (about 5 minutes)

Before starting: configure `.env`, apply committed migrations with `npm run db:deploy`, seed a dedicated test database, and copy the three role-session cookies into Postman variables. The seed resets demonstration data.

| Step | Terminal or window | What appears | What I say |
| --- | --- | --- | --- |
| 1 | `npm run dev` and `npm run ws:dev` | WebSocket listening at `ws://localhost:8080` | "The API and the real-time server are separate processes." |
| 2 | `npm run db:studio` | Tables `User`, `Enrollment`, `Grade`, `GradeAudit` | "This is the model; a grade hangs from an enrollment." |
| 3 | Postman → folder 1 → *Run* | All green: 201, 200, 409, 204 | "Full CRUD with validation; the 409 comes from the unique constraint." |
| 4 | Postman → folders 3 and 4 | 403, 401, 400 | "A student cannot list users: permissions are checked on the server." |
| 5 | Browser as `jperez` + Postman folder 2 (*Record FINAL grade*) | The notification reaches the bell without reloading | "That's WebSocket: the server pushes the message." |
| 6 | Postman → folder 5 or `npm run webhook:simulate` | 200, 200 `duplicate: true`, 401 | "HMAC signature and idempotency: a retry is not applied twice." |
| 7 | `http://localhost:3000/api/graphql` | A query with few fields and the deep query rejected | "The client picks the fields; we limit the depth." |
| 8 | `npm run grpc:demo` | 1 unary reply + 3 events PENDING → SENT → DELIVERED | "`.proto` contract, binary over HTTP/2, streaming." |
| 9 | `npm run soap:demo` | WSDL, XML Envelope, response and `soap:Fault` | "Header with WS-Security and the Fault with fake credentials." |

**Plan B if something fails:**

| Failure | Quick fix |
| --- | --- |
| The Neon database does not respond | Point `DATABASE_URL` to Docker (`docker compose up -d`), then `npm run db:deploy` and `npm run db:seed` |
| Postman tokens expired (401 everywhere) | Sessions last 1 hour: log in again and copy `authjs.session-token` |
| The bell does not update | Check that `npm run ws:dev` is running; explain that the grade was saved anyway and shows up on reload |
| `webhook:simulate` says there is no pending notification | Record a grade as `mfernandez` first (step 5) |
| Port already in use | Close the previous process or restart the terminal |

---

## 4. Likely questions and answers

### Database

**Why PostgreSQL and not MongoDB?** The data is highly relational (users, courses, enrollments, grades) and we need
constraints (unique keys, foreign keys) and transactions. A relational database provides that.

**Why is `Enrollment` a table and not a list of courses inside the user?** It is a many-to-many relation with its own
data (the term), and grades and attendance depend on it. That way a grade always knows which course and term it
belongs to.

**What happens if a student is deleted?** Their enrollments are deleted in cascade, and with them their grades and
attendance (`onDelete: Cascade`). On the other hand, a teacher who teaches courses or recorded grades **cannot** be
deleted (`onDelete: Restrict`), and if a grade is deleted its audit records are kept (`SetNull`).

**Why `Decimal` and not `Float` for the grade?** `Float` is binary and cannot represent many decimal fractions such as 8.1 exactly. `Decimal(4,2)`
stores exactly two decimals, from 0.00 to 99.99, and Zod limits it to 0–10.

**What are the indexes for?** So that searching by name, filtering by role and listing by course and term do not scan
the whole table as it grows (RF-05).

**`migrate dev` vs `migrate deploy`?** `dev` compares the schema with the database, creates a new migration file and
applies it (development). `deploy` only applies migrations that already exist, without creating anything (production
and CI).

### REST API

**How does pagination work?** `page` and `pageSize` (max 50) become Prisma's `skip` and `take`; the response includes
`meta` with `total`, `page`, `pageSize` and `totalPages`. The count and the query run in parallel with `Promise.all`.

**Which status code for each case?** 201 created, 204 deleted, 400 invalid data or malformed JSON, 401 no session,
403 not allowed or disallowed origin, 404 not found, 409 duplicate (Prisma error `P2002`), 500 internal error with an
id to look it up in the log.

**Why validate on the server if the form already validates?** Because anyone can skip the form and call the API
directly (with Postman, for example). The Zod schemas are the same in the form and in the API.

**How do you stop a student from seeing another student's grades?** On the server: `gradeFilterByRole` always adds
`studentId = user.id` to the `where`, even if the client sends other filters. And if a specific student is
requested, `requireStudentAccess` checks it first (OWASP A01).

**Why return 403 and not 404 when the enrollment does not exist?** To avoid revealing which ids exist: someone without
permission gets the same response whether the record exists or not.

**What does `Cache-Control: private, no-store` do?** It tells the browser and any proxy not to keep a copy of private
data such as grades. Public data (announcements, catalog) is cached (`max-age`).

**How is SQL injection prevented?** Prisma sends values as parameters, separate from the SQL. Searching for
`' OR 1=1 --` looks for that literal text and returns nothing (it is in the Postman collection).

### Grades, transactions and auditing

**What happens when a teacher records a grade?** `recordGrade`: 1) checks that the user teaches that course; 2) in a
transaction, upserts the grade and creates the audit record; 3) creates the notification, pushes it over WebSocket and
hands it to the email provider.

**Why a transaction?** So the grade and its audit record are saved together or not at all: a grade change can never
exist without a record of who made it.

**What is an upsert?** Update if it exists, create if it does not. It looks up the unique key `enrollmentId + type`, so
partial grades are never duplicated.

### GraphQL

**When REST and when GraphQL?** REST for CRUD: simple, cacheable and with HTTP status codes. GraphQL when the client
wants to choose the fields (for example, only the grade values) in a single request.

**Why can GraphQL return 200 with a resolver error?** Execution can produce partial data and errors; the `errors` array carries `extensions.code`. Transport and validation errors can use other HTTP statuses.

**What is the depth limit for?** An extremely nested query can take the server down. It is rejected during validation,
before touching the database.

### WebSocket

**Why not plain HTTP for notifications?** With HTTP the browser would have to ask every few seconds (polling). With
WebSocket the connection stays open and the server sends the notice right away.

**Why is the ws-server a separate process?** Vercel runs functions that end when they respond; it cannot keep
connections open. The ws-server is deployed on Render.

**How is the connection authenticated?** The session cookie does not reach the ws-server (different port). The browser
asks `/api/notifications/token` for a 5-minute HS256-signed JWT and sends it when opening the connection; the server
verifies it together with the `Origin` during the handshake. If it is invalid, it responds 401 and closes.

**What if the ws-server goes down?** The grade is still saved; the client retries with exponential backoff and, after
5 failures, polls `/api/notifications` every 30 seconds.

### Webhook

**Difference between WebSocket and webhook?** WebSocket: a persistent connection between browser and server. Webhook:
a `POST` from one server to another whenever something happens; here the email provider tells us whether it delivered
the message.

**How do you know the webhook comes from the provider and not an attacker?** An `HMAC-SHA256(secret, timestamp.body)`
signature in the `x-signature` header, compared with `timingSafeEqual` so response timing leaks nothing. Events older
than 5 minutes are also rejected (replay attacks).

**What is idempotency and how did you implement it?** Repeating the same request gives the same result. The provider
retries if we do not answer 2xx, so I store the event id as the primary key of `WebhookEvent`; if it arrives again,
the database throws `P2002` and I answer 200 with `duplicate: true` without applying the change twice.

### gRPC

**What is the `.proto` file?** The contract between the services: it defines the `Notifications` service, its methods
and the typed messages. The numbers (`= 1`, `= 2`) identify each field in the binary format and must not change once
published.

**Unary vs streaming?** `SendNotice` is unary: one request, one response. `WatchDelivery` is server streaming: one
request and several responses over time (PENDING → SENT → DELIVERED).

**Why gRPC between services instead of REST?** A strict contract, smaller binary messages over HTTP/2, streaming and
deadlines. It is not used from the browser because browsers cannot speak gRPC directly.

**How is it protected?** A token in the metadata (`authorization: Bearer ...`), a 3-second deadline on the client and
status codes (`UNAUTHENTICATED`, `INVALID_ARGUMENT`, `NOT_FOUND`). Production would use TLS
(`ServerCredentials.createSsl`).

### SOAP

**Parts of the WSDL?** `types` (XSD schema of the data), `message` (input and output), `portType` (the `GetGrades`
operation), `binding` (SOAP over HTTP, document/literal style and the `soapAction`) and `service` (the service URL).

**Parts of a SOAP message?** `Envelope`, `Header` (WS-Security with the service's username and password goes here) and
`Body` (the `GetGradesRequest`). If something fails, the Body carries a `soap:Fault`.

**When would SOAP be used today?** To integrate with banking, government or legacy systems that require a formal WSDL
contract and WS-Security.

---

## 5. Commands to know by heart

```powershell
npm run dev                # app at http://localhost:3000
npm run ws:dev             # WebSocket server at ws://localhost:8080
npm run db:migrate         # create/apply migrations (development)
npm run db:deploy  # apply existing migrations (another DB or production)
npm run db:seed            # seed data
npm run db:studio          # browse the tables at http://localhost:5555
npm run grpc:demo          # gRPC demo
npm run soap:demo          # SOAP demo
npm run webhook:simulate    # signed event, duplicate and fake signature
```

Users: `admin@uce.edu.ec`, `mfernandez@uce.edu.ec`, `jperez@uce.edu.ec` · password `SEED_PASSWORD` (`Uce2026*Demo` by
default).

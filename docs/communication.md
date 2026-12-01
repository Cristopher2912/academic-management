# Communication mechanisms

**Owner:** Sarith Chamorro (backend and integrations).

| Mechanism | Kind | Purpose / location |
| --- | --- | --- |
| REST | Architectural style | Resource CRUD in `src/app/api/` |
| GraphQL | Query language | Select grade fields and record grades in `src/server/graphql/` |
| WebSocket | Bidirectional protocol | Live student notifications, `ws-server/` and `src/lib/ws-client.ts` |
| Webhook | Integration pattern | Email/SMS delivery callback at `/api/webhooks/email` |
| gRPC | RPC framework | Independent grades client and notification server in `services/grpc/` |
| SOAP | XML protocol | Institutional `GetGrades` integration in `services/soap/` |

These mechanisms demonstrate different integration needs; gRPC and SOAP are independent runnable modules.

## REST

Private routes validate with Zod, verify server-side permissions, use Prisma, return generic errors and set `Cache-Control: private, no-store`. See [openapi.yaml](openapi.yaml) and [Postman collection](postman/academic-management.postman_collection.json).

| Route | Access / behavior |
| --- | --- |
| `GET /api/users?q=&role=&page=&pageSize=` | ADMIN; paginated search and role filter |
| `POST /api/users`, `PATCH / DELETE /api/users/:id` | ADMIN; passwords are hashed |
| `GET /api/users/:id` | ADMIN or the same user |
| `GET /api/courses?q=&teacherId=` | Role-filtered courses; teachers see own, students see enrolled |
| `POST /api/courses`, `PATCH / DELETE /api/courses/:id` | ADMIN |
| `GET /api/enrollments?courseId=&studentId=&period=&q=` | Role-filtered pagination |
| `POST /api/enrollments`, `DELETE /api/enrollments/:id` | ADMIN; enroll/cancel |
| `GET /api/grades?studentId=&courseId=&period=&type=&q=` | Role-filtered pagination |
| `POST /api/grades` | Course teacher; upsert, audit and notify |
| `GET / PATCH / DELETE /api/grades/:id` | Authorized read; mutations only by course teacher |
| `GET /api/attendance?courseId=&date=` | Course teacher or ADMIN; class roster |
| `POST /api/attendance` | Course teacher; save attendance for a date |
| `GET /api/announcements`, `POST /api/announcements` | Public read / ADMIN publication and ISR invalidation |
| `GET / PATCH /api/notifications` | Own notifications; PATCH `{ "all": true }` marks own unread notices read |
| `GET /api/notifications/token` | Authenticated; five-minute WebSocket handshake token |
| `GET /api/public/courses` | Public, cookie-free catalog for Jamstack |

HTTP codes: 200 success, 201 created, 204 deleted, 400 invalid input/JSON, 401 unauthenticated, 403 forbidden, 404 missing, 409 conflict, 429 rate-limited, 500 generic internal error.

```json
{ "data": [{ "id": "...", "name": "Juan Pérez" }], "meta": { "total": 20, "page": 1, "pageSize": 10, "totalPages": 2 } }
```

## GraphQL

`POST /api/graphql` shares the session, authorization and grade service used by REST. Development GraphiQL is available at the same endpoint; sign in in the same browser first. See [graphql-examples.md](graphql-examples.md).

```graphql
query {
  studentGrades(studentId: "<id>") {
    type
    value
    course { code name }
  }
}
mutation {
  recordGrade(enrollmentId: "<id>", type: MIDTERM2, value: 9.5) {
    id
    value
    student { name }
  }
}
```

The depth limit is 5 (`depth-limit.ts`). Resolver errors carry an `errors` array and `extensions.code`; successful execution transport can remain HTTP 200 even when a resolver reports an authorization error. Syntax/validation/transport failures can have different HTTP statuses.

## WebSocket

```mermaid
sequenceDiagram
    participant S as Student browser
    participant A as Next.js API
    participant W as WebSocket server
    participant T as Teacher
    S->>A: GET /api/notifications/token (session cookie)
    A-->>S: Signed five-minute token
    S->>W: Upgrade with token
    W->>W: Validate token and Origin
    W-->>S: 101 Switching Protocols
    T->>A: POST /api/grades
    A->>A: Save grade, audit and notification
    A->>W: POST /publish with internal secret
    W-->>S: Notification push
    loop Every 30 seconds
        W->>S: ping
        S-->>W: pong
    end
```

The independent server can keep connections open on a long-running host; the web app may use serverless deployment. The handshake validates an HS256 token and Origin, maximum message size is 4 KB, and production uses WSS. `/publish` requires the internal secret, compared in constant time.

The client reconnects with exponential backoff (1, 2, 4 seconds up to 30 seconds). After five failures, the interface falls back to notification polling every 30 seconds. A WebSocket outage does not roll back a saved grade. The bell displays connection state, unread count, and a mark-read action.

## Webhook

The email/SMS provider simulator posts an event with `x-signature` and `x-timestamp`. The server verifies a five-minute timestamp window and `HMAC-SHA256(WEBHOOK_SECRET, timestamp + "." + rawBody)` with `timingSafeEqual`. Invalid signatures or expired timestamps return 401.

A transaction inserts `WebhookEvent` and updates `Notification.deliveryStatus`. The provider event ID is unique: retries return 200 with `duplicate: true` without applying the update twice. Internal failures return 500 so a provider can retry. Run `npm run webhook:simulate` after creating a grade notification to demonstrate valid, repeated and invalid-signature events. This script is a provider simulator; it does not prove delivery by an external email provider.

## gRPC

`npm run grpc:demo` runs a notification server (default port 50051) and a grades client. `services/grpc/notifications.proto` is the proto3 contract. `SendNotice` is unary (one request/reply); `WatchDelivery` streams `PENDING` → `SENT` → `DELIVERED`.

Calls use HTTP/2 and Protocol Buffer messages, metadata `authorization: Bearer ...`, a three-second client deadline and statuses such as `UNAUTHENTICATED`, `INVALID_ARGUMENT` and `NOT_FOUND`. Local demo transport is unencrypted; remote deployment requires TLS (`ServerCredentials.createSsl`). Browser use would require a suitable bridge such as gRPC-Web.

## SOAP and WSDL

`npm run soap:demo` starts and consumes `http://localhost:8001/soap/academic?wsdl`, displays XML and demonstrates a fault with invalid credentials.

| WSDL section | Contents |
| --- | --- |
| `types` | XSD `GetGradesRequest` (`studentEmail`, optional `period`) and `GetGradesResponse` (`studentName`, `average`, grades) |
| `message` | `GetGradesInput`, `GetGradesOutput`, each with a `parameters` part |
| `portType` | `GetGrades` operation and input/output |
| `binding` | SOAP over HTTP, document/literal, `soapAction="urn:uce:academic#GetGrades"` |
| `service` | Endpoint `http://localhost:8001/soap/academic` |

A SOAP message contains Envelope, Header and Body. The Header carries the service's WS-Security UsernameToken; the Body carries `GetGradesRequest` or a `soap:Fault`. The library demo uses SOAP 1.1 (`http://schemas.xmlsoap.org/soap/envelope/`); SOAP 1.2 uses the namespace `http://www.w3.org/2003/05/soap-envelope` and `application/soap+xml`.

## Defense comparisons

REST suits straightforward CRUD and HTTP status handling; GraphQL lets the caller select fields. WebSocket is a persistent browser/server connection; webhook is a server-to-server event POST. gRPC provides a typed binary contract, streaming and deadlines between services. SOAP provides a WSDL contract and WS-Security for institutional integrations. Idempotency means repeated provider events do not apply the same change more than once.

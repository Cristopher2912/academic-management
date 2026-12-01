# Communication mechanisms

**Owner:** Sarith Chamorro (backend and integrations)

| Mechanism | Category | Where | What it is used for |
| --- | --- | --- | --- |
| REST | Architectural style | `src/app/api/*` | CRUD for users, courses, enrollments, grades, attendance and announcements |
| GraphQL | Query language | `src/app/api/graphql`, `src/server/graphql` | Query grades choosing the fields, and record grades |
| WebSocket | Bidirectional protocol | `ws-server/`, `src/lib/ws-client.ts` | Real-time notice to the student when a grade is published |
| Webhook | Integration pattern | `src/app/api/webhooks/email` | The email/SMS provider confirms delivery |
| gRPC | RPC framework | `services/grpc/` | notas-service → notificaciones-service (standalone module) |
| SOAP | XML protocol | `services/soap/` | `GetGrades` service for institutional systems (standalone module) |

Each mechanism is used where it fits; they were not forced into the same feature.

Route names, JSON fields and API messages are in Spanish because that is what the application exposes
(`notas` = grades, `materias` = courses, `matriculas` = enrollments, `asistencias` = attendance, `anuncios` =
announcements, `usuarios` = users, `notificaciones` = notifications).

## 1. REST API

Every route validates with Zod (MON-01), checks permissions on the server (MON-03), uses Prisma (MON-04), returns
generic errors (MON-06) and sends `Cache-Control: private, no-store` on private data. The contract is in
[`openapi.yaml`](./openapi.yaml).

| Method and route | Who | What it does |
| --- | --- | --- |
| `GET /api/usuarios?q=&rol=&page=&pageSize=` | ADMIN | Paginated list with search and role filter |
| `POST /api/usuarios` | ADMIN | Create user (password hashed with bcrypt) |
| `GET / PATCH / DELETE /api/usuarios/:id` | ADMIN (GET also the user themselves) | Get, update, delete |
| `GET /api/materias?q=&docenteId=` | Everyone (teachers see theirs, students the ones they are enrolled in) | Paginated list |
| `POST /api/materias`, `PATCH / DELETE /api/materias/:id` | ADMIN | Create, update, delete |
| `GET /api/matriculas?materiaId=&estudianteId=&periodo=&q=` | Filtered by role | Paginated list |
| `POST /api/matriculas`, `DELETE /api/matriculas/:id` | ADMIN | Enroll, cancel |
| `GET /api/notas?estudianteId=&materiaId=&periodo=&tipo=&q=` | Filtered by role | Paginated list |
| `POST /api/notas` | The course TEACHER | Record or update a grade → audit log + WebSocket |
| `GET / PATCH / DELETE /api/notas/:id` | GET with access to the student; PATCH/DELETE the course teacher | Get, change, delete |
| `GET /api/asistencias?materiaId=&fecha=` | The course TEACHER or ADMIN | Class list |
| `POST /api/asistencias` | The course TEACHER | Save the attendance for a date |
| `GET /api/anuncios`, `POST /api/anuncios` | Public / ADMIN | List / publish (regenerates the ISR page) |
| `GET / PATCH /api/notificaciones` | Logged-in user | Get / mark their own as read |
| `GET /api/notificaciones/token` | Logged-in user | 5-minute token to open the WebSocket |
| `GET /api/public/materias` | Public (no cookies) | Catalog for the Jamstack module |

**HTTP status codes:** 200 OK · 201 created · 204 deleted · 400 invalid data · 401 no session · 403 not allowed ·
404 not found · 409 duplicate · 500 internal error (no details).

Example of a paginated response:

```json
{ "datos": [ { "id": "...", "nombre": "Juan Pérez" } ], "meta": { "total": 20, "page": 1, "pageSize": 10, "totalPages": 2 } }
```

## 2. GraphQL

Endpoint `POST /api/graphql`. In development, opening `http://localhost:3000/api/graphql` shows GraphiQL for testing.
More examples in [`graphql-examples.md`](./graphql-examples.md).

```graphql
# Query: the client chooses exactly the fields it needs
query {
  notasPorEstudiante(estudianteId: "<id>") {
    tipo
    valor
    materia { codigo nombre }
  }
}

# Mutation: record a grade (only the course teacher)
mutation {
  registrarNota(matriculaId: "<id>", tipo: PARCIAL2, valor: 9.5) {
    id
    valor
    estudiante { nombre }
  }
}
```

- The resolvers use the same authorization (`puedeVerEstudiante`) and the same logic (`registrarNota`) as REST.
- **Depth limit of 5** (`limite-profundidad.ts`): prevents nested queries that overload the server.
- Errors return HTTP 200 with an `errors` array and a code in `extensions.code` (401, 403, 400).

## 3. WebSocket

```mermaid
sequenceDiagram
    participant E as Student's browser
    participant N as Next.js (API)
    participant W as ws-server
    participant D as Teacher
    E->>N: GET /api/notificaciones/token (session cookie)
    N-->>E: 5-minute JWT
    E->>W: HTTP Upgrade: websocket ?token=...
    W->>W: verifies token and Origin
    W-->>E: 101 Switching Protocols
    D->>N: POST /api/notas
    N->>N: saves grade + audit + Notificacion
    N->>W: POST /publicar (internal secret)
    W-->>E: {"tipo":"notificacion", ...} (push)
    loop every 30 s
        W->>E: ping
        E-->>W: pong
    end
```

- **Why a separate process:** Vercel runs functions that end when they respond; it cannot keep connections open. The
  ws-server is deployed on Render.
- **Security:** authentication in the handshake with a signed token (HS256), `Origin` check, messages of at most 4 KB,
  `wss://` in production. The `/publicar` endpoint requires an internal secret compared with `timingSafeEqual`.
- **Resilience:** the client reconnects with exponential backoff (1 s, 2 s, 4 s … 30 s). After 5 failures it reports
  `sin-conexion` (offline) and the UI switches to polling `/api/notificaciones` every 30 s. If the ws-server is down,
  the grade is still saved.

## 4. Webhook

```mermaid
sequenceDiagram
    participant P as Email/SMS provider
    participant A as /api/webhooks/email
    participant B as PostgreSQL
    P->>A: POST event + x-signature + x-timestamp
    A->>A: timestamp ≤ 5 min and valid HMAC signature
    alt invalid signature or expired
        A-->>P: 401
    else valid
        A->>B: create WebhookEvento(id) + update Notificacion
        alt repeated id (retry)
            A-->>P: 200 duplicado: true
        else new
            A-->>P: 200 recibido
        end
    end
    Note over P,A: If A answers 5xx or does not answer, the provider retries with exponential backoff
```

- **Signature:** `HMAC-SHA256(WEBHOOK_SECRET, "<timestamp>.<raw body>")`, compared with `timingSafeEqual`.
- **Idempotency:** the event id is the key of `WebhookEvento`; a retry does not apply the change twice.
- **Test:** `npm run webhook:simular` sends a valid event (200), the same one again (200 duplicate) and one with a fake
  signature (401). In this project the provider is simulated with that script, which signs exactly like a real one.

## 5. gRPC (standalone module)

`npm run grpc:demo` starts **two processes**: `notificaciones-service` (server, port 50051) and `notas-service`
(client).

- **Contract:** `services/grpc/notificaciones.proto` (Protocol Buffers, `proto3`).
- **Unary call** `SendNotice`: one request and one response.
- **Server streaming** `WatchDelivery`: the server sends PENDIENTE → ENVIADA → ENTREGADA (pending → sent → delivered).
- **3 s deadline** on the client, **token in metadata** (`authorization: Bearer ...`) and gRPC status codes
  (`UNAUTHENTICATED`, `INVALID_ARGUMENT`, `NOT_FOUND`).
- It travels over **HTTP/2** with binary messages. Locally without TLS; in production `ServerCredentials.createSsl`.
- It is not used from the browser because browsers cannot speak gRPC directly (they would need gRPC-Web).

## 6. SOAP (standalone module)

`npm run soap:demo` starts the service at `http://localhost:8001/soap/academic?wsdl`, consumes it and prints the XML.

### Parts of the WSDL (`services/soap/academic.wsdl`)

| Section | Content in this service |
| --- | --- |
| `types` | XSD schema: `GetGradesRequest` (studentEmail, optional period), `GetGradesResponse` (studentName, average, list of `Grade`) |
| `message` | `GetGradesInput` and `GetGradesOutput`, each with a `parameters` part |
| `portType` | The interface: the `GetGrades` operation with its input and output |
| `binding` | How it travels: SOAP over HTTP, `document/literal` style, `soapAction="urn:uce:academic#GetGrades"` |
| `service` | Where it lives: `http://localhost:8001/soap/academic` |

### Message sent

```xml
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Header>
    <wsse:Security> <!-- WS-Security: UsernameToken with the service's username and password -->
      <wsse:UsernameToken><wsse:Username>servicio-academico</wsse:Username><wsse:Password>...</wsse:Password></wsse:UsernameToken>
    </wsse:Security>
  </soap:Header>
  <soap:Body>
    <GetGradesRequest xmlns="urn:uce:academic"><studentEmail>jperez@uce.edu.ec</studentEmail></GetGradesRequest>
  </soap:Body>
</soap:Envelope>
```

- If the data is invalid or the credentials are fake, it responds with a `soap:Fault`.
- SOAP 1.1 is used for library compatibility; SOAP 1.2 changes the Envelope namespace
  (`http://www.w3.org/2003/05/soap-envelope`) and the content type (`application/soap+xml`).

## 7. Comparisons (for the defense)

| Question | Short answer |
| --- | --- |
| REST or GraphQL for CRUD? | REST: simple, cacheable and with HTTP status codes. GraphQL was added for queries where the client chooses the fields. |
| WebSocket or webhook? | WebSocket: persistent browser–server connection. Webhook: one POST per event between two servers. |
| Why gRPC between services? | Strict contract in `.proto`, fast binary format over HTTP/2, streaming and deadlines. |
| When SOAP? | To integrate with banking, government or legacy systems that require WSDL and WS-Security. |
| What is idempotency? | Repeating the same request produces the same result; key for webhooks because the provider retries. |
| Why does the WebSocket token last 5 min? | It travels in the URL; if it leaks into a log, it expires quickly. It is only used to open the connection. |

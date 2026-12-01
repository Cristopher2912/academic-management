# Mecanismos de comunicación

**Responsable:** Sarith Chamorro (backend e integraciones)

| Mecanismo | Categoría | Dónde está | Para qué se usa |
| --- | --- | --- | --- |
| REST | Estilo arquitectónico | `src/app/api/*` | CRUD de usuarios, materias, matrículas, notas, asistencia y anuncios |
| GraphQL | Lenguaje de consultas | `src/app/api/graphql`, `src/server/graphql` | Consultar notas eligiendo los campos y registrar notas |
| WebSocket | Protocolo bidireccional | `ws-server/`, `src/lib/ws-client.ts` | Aviso en vivo al estudiante cuando se publica su nota |
| Webhook | Patrón de integración | `src/app/api/webhooks/email` | El proveedor de correo/SMS confirma la entrega |
| gRPC | Framework RPC | `services/grpc/` | notas-service → notificaciones-service (módulo independiente) |
| SOAP | Protocolo XML | `services/soap/` | Servicio `GetGrades` para sistemas institucionales (módulo independiente) |

Cada mecanismo se usa donde encaja; no se integraron artificialmente en la misma función.

## 1. API REST

Todas las rutas validan con Zod (MON-01), verifican permisos en el servidor (MON-03), usan Prisma (MON-04), responden
errores genéricos (MON-06) y envían `Cache-Control: private, no-store` en datos privados. El contrato está en
[`openapi.yaml`](./openapi.yaml).

| Método y ruta | Quién | Qué hace |
| --- | --- | --- |
| `GET /api/usuarios?q=&rol=&page=&pageSize=` | ADMIN | Lista paginada con búsqueda y filtro por rol |
| `POST /api/usuarios` | ADMIN | Crear usuario (contraseña con bcrypt) |
| `GET / PATCH / DELETE /api/usuarios/:id` | ADMIN (GET también el propio usuario) | Ver, editar, eliminar |
| `GET /api/materias?q=&docenteId=` | Todos (docente ve las suyas, estudiante las matriculadas) | Lista paginada |
| `POST /api/materias`, `PATCH / DELETE /api/materias/:id` | ADMIN | Crear, editar, eliminar |
| `GET /api/matriculas?materiaId=&estudianteId=&periodo=&q=` | Filtrado por rol | Lista paginada |
| `POST /api/matriculas`, `DELETE /api/matriculas/:id` | ADMIN | Matricular, anular |
| `GET /api/notas?estudianteId=&materiaId=&periodo=&tipo=&q=` | Filtrado por rol | Lista paginada |
| `POST /api/notas` | DOCENTE de la materia | Registrar o actualizar nota → auditoría + WebSocket |
| `GET / PATCH / DELETE /api/notas/:id` | GET con acceso al estudiante; PATCH/DELETE docente de la materia | Ver, cambiar, eliminar |
| `GET /api/asistencias?materiaId=&fecha=` | DOCENTE de la materia o ADMIN | Lista de la clase |
| `POST /api/asistencias` | DOCENTE de la materia | Guardar la asistencia de una fecha |
| `GET /api/anuncios`, `POST /api/anuncios` | Público / ADMIN | Listar / publicar (regenera la página ISR) |
| `GET / PATCH /api/notificaciones` | Usuario con sesión | Ver / marcar como leídas las propias |
| `GET /api/notificaciones/token` | Usuario con sesión | Token de 5 min para abrir el WebSocket |
| `GET /api/public/materias` | Público (sin cookies) | Catálogo para el módulo Jamstack |

**Códigos HTTP:** 200 OK · 201 creado · 204 eliminado · 400 datos inválidos · 401 sin sesión · 403 sin permiso ·
404 no encontrado · 409 duplicado · 500 error interno (sin detalles).

Ejemplo de respuesta paginada:

```json
{ "datos": [ { "id": "...", "nombre": "Juan Pérez" } ], "meta": { "total": 20, "page": 1, "pageSize": 10, "totalPages": 2 } }
```

## 2. GraphQL

Endpoint `POST /api/graphql`. En desarrollo, abrir `http://localhost:3000/api/graphql` muestra GraphiQL para probar.

```graphql
# Query: el cliente elige exactamente los campos que necesita
query {
  notasPorEstudiante(estudianteId: "<id>") {
    tipo
    valor
    materia { codigo nombre }
  }
}

# Mutation: registrar una nota (solo el docente de la materia)
mutation {
  registrarNota(matriculaId: "<id>", tipo: PARCIAL2, valor: 9.5) {
    id
    valor
    estudiante { nombre }
  }
}
```

- Los resolvers usan la misma autorización (`puedeVerEstudiante`) y la misma lógica (`registrarNota`) que REST.
- **Límite de profundidad 5** (`limite-profundidad.ts`): evita consultas anidadas que saturen el servidor.
- Los errores devuelven HTTP 200 con un arreglo `errors` y un código en `extensions.code` (401, 403, 400).

## 3. WebSocket

```mermaid
sequenceDiagram
    participant E as Navegador del estudiante
    participant N as Next.js (API)
    participant W as ws-server
    participant D as Docente
    E->>N: GET /api/notificaciones/token (cookie de sesión)
    N-->>E: token JWT de 5 min
    E->>W: HTTP Upgrade: websocket ?token=...
    W->>W: verifica token y Origin
    W-->>E: 101 Switching Protocols
    D->>N: POST /api/notas
    N->>N: guarda nota + auditoría + Notificacion
    N->>W: POST /publicar (secreto interno)
    W-->>E: {"tipo":"notificacion", ...} (push)
    loop cada 30 s
        W->>E: ping
        E-->>W: pong
    end
```

- **Por qué un proceso aparte:** Vercel ejecuta funciones que terminan al responder; no puede mantener conexiones
  abiertas. El ws-server se despliega en Render.
- **Seguridad:** autenticación en el handshake con token firmado (HS256), verificación de `Origin`, mensajes de máximo
  4 KB, `wss://` en producción. El endpoint `/publicar` exige un secreto interno comparado con `timingSafeEqual`.
- **Resiliencia:** el cliente reconecta con espera exponencial (1 s, 2 s, 4 s … 30 s). Tras 5 fallos informa
  `sin-conexion` y la interfaz pasa a consultar `/api/notificaciones` cada 30 s (polling de respaldo). Si el ws-server
  está caído, la nota se guarda igual.

## 4. Webhook

```mermaid
sequenceDiagram
    participant P as Proveedor de correo/SMS
    participant A as /api/webhooks/email
    participant B as PostgreSQL
    P->>A: POST evento + x-signature + x-timestamp
    A->>A: timestamp ≤ 5 min y firma HMAC válida
    alt firma inválida o expirado
        A-->>P: 401
    else válido
        A->>B: crear WebhookEvento(id) + actualizar Notificacion
        alt id repetido (reintento)
            A-->>P: 200 duplicado: true
        else nuevo
            A-->>P: 200 recibido
        end
    end
    Note over P,A: Si A responde 5xx o no responde, el proveedor reintenta con espera exponencial
```

- **Firma:** `HMAC-SHA256(WEBHOOK_SECRET, "<timestamp>.<cuerpo crudo>")`, comparada con `timingSafeEqual`.
- **Idempotencia:** el id del evento es la clave de `WebhookEvento`; un reintento no aplica el cambio dos veces.
- **Prueba:** `npm run webhook:simular` envía un evento válido (200), el mismo otra vez (200 duplicado) y uno con firma
  falsa (401). En este proyecto el proveedor se simula con ese script, que firma exactamente como uno real.

## 5. gRPC (módulo independiente)

`npm run grpc:demo` levanta **dos procesos**: `notificaciones-service` (servidor, puerto 50051) y `notas-service`
(cliente).

- **Contrato:** `services/grpc/notificaciones.proto` (Protocol Buffers, `proto3`).
- **Llamada unaria** `SendNotice`: una petición y una respuesta.
- **Streaming del servidor** `WatchDelivery`: el servidor envía PENDIENTE → ENVIADA → ENTREGADA.
- **Deadline de 3 s** en el cliente, **token en metadatos** (`authorization: Bearer ...`) y códigos de estado gRPC
  (`UNAUTHENTICATED`, `INVALID_ARGUMENT`, `NOT_FOUND`).
- Viaja sobre **HTTP/2** con mensajes binarios. En local sin TLS; en producción `ServerCredentials.createSsl`.
- No se usa desde el navegador porque los navegadores no hablan gRPC directamente (necesitarían gRPC-Web).

## 6. SOAP (módulo independiente)

`npm run soap:demo` levanta el servicio en `http://localhost:8001/soap/academic?wsdl`, lo consume y muestra el XML.

### Partes del WSDL (`services/soap/academic.wsdl`)

| Sección | Contenido en este servicio |
| --- | --- |
| `types` | Esquema XSD: `GetGradesRequest` (studentEmail, period opcional), `GetGradesResponse` (studentName, average, lista de `Grade`) |
| `message` | `GetGradesInput` y `GetGradesOutput`, cada uno con una parte `parameters` |
| `portType` | La interfaz: operación `GetGrades` con su entrada y salida |
| `binding` | Cómo viaja: SOAP sobre HTTP, estilo `document/literal`, `soapAction="urn:uce:academic#GetGrades"` |
| `service` | Dónde está: `http://localhost:8001/soap/academic` |

### Mensaje enviado

```xml
<soap:Envelope xmlns:soap="http://schemas.xmlsoap.org/soap/envelope/">
  <soap:Header>
    <wsse:Security> <!-- WS-Security: UsernameToken con usuario y clave del servicio -->
      <wsse:UsernameToken><wsse:Username>servicio-academico</wsse:Username><wsse:Password>...</wsse:Password></wsse:UsernameToken>
    </wsse:Security>
  </soap:Header>
  <soap:Body>
    <GetGradesRequest xmlns="urn:uce:academic"><studentEmail>jperez@uce.edu.ec</studentEmail></GetGradesRequest>
  </soap:Body>
</soap:Envelope>
```

- Si los datos son inválidos o las credenciales son falsas, responde un `soap:Fault`.
- Se usa SOAP 1.1 por compatibilidad con la librería; SOAP 1.2 cambia el namespace del Envelope
  (`http://www.w3.org/2003/05/soap-envelope`) y el tipo de contenido (`application/soap+xml`).

## 7. Comparaciones (para la defensa)

| Pregunta | Respuesta corta |
| --- | --- |
| ¿REST o GraphQL para el CRUD? | REST: simple, cacheable y con códigos HTTP. GraphQL se agregó para consultas donde el cliente elige los campos. |
| ¿WebSocket o webhook? | WebSocket: conexión persistente navegador–servidor. Webhook: un POST por evento entre dos servidores. |
| ¿Por qué gRPC entre servicios? | Contrato estricto en `.proto`, binario rápido sobre HTTP/2, streaming y deadlines. |
| ¿Cuándo SOAP? | Para integrarse con sistemas bancarios, gubernamentales o heredados que exigen WSDL y WS-Security. |
| ¿Qué es idempotencia? | Repetir la misma petición produce el mismo resultado; clave en webhooks porque el proveedor reintenta. |
| ¿Por qué el token del WebSocket dura 5 min? | Viaja en la URL; si se filtra en un log, caduca rápido. Solo sirve para abrir la conexión. |

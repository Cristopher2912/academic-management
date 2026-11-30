# PROYECTO: Sistema de Gestión Académica (UCE – Programación Web)

> Archivo de especificación para el agente de Antigravity. Guardar en la raíz del repositorio.
> Regla para el agente: leer este archivo completo antes de cualquier tarea y cumplirlo. No inventar alcance fuera de él.

## 1. Contexto

Tarea práctica grupal de Programación Web (7.º semestre, Ing. Juan Pablo Guevara, 20 puntos).
Aplicación web real (no datos simulados, no pantallas estáticas) para que **administradores, docentes y estudiantes**
gestionen materias, matrículas, notas, asistencia y notificaciones.

Integrantes y responsables:
| Integrante | Rol | Carpetas principales |
| --- | --- | --- |
| Cristopher Alquinga | Arquitectura y frontend | `src/app/(public)`, `src/app/(app)`, `src/lib/query`, `src/stores`, `jamstack/` |
| Milisen Narváez | UI/UX y formularios | `src/components/ui`, `src/components/forms`, `src/app/(app)/demo`, `src/app/globals.css` |
| Sarith Chamorro | Backend e integraciones | `prisma/`, `src/app/api`, `src/server`, `ws-server/`, `services/grpc`, `services/soap` |
| Kevin Tenorio | Seguridad, pruebas y DevOps | `src/auth*`, `src/proxy.ts`, `next.config.ts`, `tests/`, `docs/`, `.github/` |

## 2. Stack obligatorio

- **Next.js 16 (App Router)** + **TypeScript** + **React 19**
- **PostgreSQL** + **Prisma** (todas las consultas por Prisma o `$queryRaw` con parámetros; nunca concatenar SQL)
- **Auth.js (NextAuth v5)** con credenciales + **bcrypt**; sesión en cookie HttpOnly/Secure/SameSite=Lax
- **Tailwind CSS v4** (tokens en `@theme`), **Zod** para validar en cliente y servidor
- **TanStack Query v5**, **Zustand v5** (con `persist`)
- **React Hook Form** + `@hookform/resolvers/zod`; **Formik** + **Yup** (solo en módulo comparativo)
- **Chakra UI v3** y **Material UI** solo en `/demo/chakra` y `/demo/mui` (no en el núcleo)
- **graphql-yoga** (GraphQL), **ws** (WebSocket), **@grpc/grpc-js** + **@grpc/proto-loader**, **soap** (Node)
- Pruebas: **Vitest** (unidad) y **Playwright** (e2e)
- Despliegue: Vercel (web) + Neon o Supabase (PostgreSQL) + Render (ws-server). Alternativa local: `docker-compose.yml`
- **Prohibido:** PWA (excluido por la tarea), secretos en el código, datos falsos en lugar de BD.

## 3. Estructura del repositorio

```
/
├─ PROYECTO.md            ← este archivo
├─ README.md              ← instalación, variables, scripts, despliegue, usuarios de prueba
├─ .env.example           ← sin credenciales reales
├─ docker-compose.yml     ← postgres + ws-server para desarrollo local
├─ prisma/schema.prisma, prisma/seed.ts
├─ src/
│  ├─ app/
│  │  ├─ (public)/carreras/        SSG
│  │  ├─ (public)/anuncios/        ISR
│  │  ├─ (public)/login/
│  │  ├─ (app)/dashboard/          SSR + CSR (indicadores)
│  │  ├─ (app)/estudiante/notas/   SSR
│  │  ├─ (app)/docente/notas/      registrar notas (RHF)
│  │  ├─ (app)/docente/asistencia/ tomar asistencia (RHF)
│  │  ├─ (app)/admin/              CSR (TanStack Query, búsqueda/filtros/paginación, CRUD)
│  │  ├─ demo/formik | demo/chakra | demo/mui | demo/ia
│  │  ├─ api/                      REST + graphql + webhooks
│  │  └─ globals.css, layout.tsx, error.tsx, not-found.tsx
│  ├─ components/ui/              sistema de diseño
│  ├─ components/forms/
│  ├─ lib/ (db.ts, query/, validation/, errors.ts, ws-client.ts)
│  ├─ server/ (services de dominio, authz.ts)
│  ├─ stores/ui-store.ts          Zustand
│  ├─ auth.ts, proxy.ts         (Next.js 16: "middleware" ahora se llama "proxy")
├─ ws-server/                     servidor WebSocket independiente
├─ services/grpc/                 notas-service ↔ notificaciones-service (.proto)
├─ services/soap/                 servicio SOAP GetGrades + WSDL
├─ jamstack/                      mini sitio estático que consume la API
├─ tests/unit, tests/e2e
└─ docs/ (informe-tecnico.md, matriz-cumplimiento.md, matriz-owasp.md, evidencia-pruebas.md, renderizado.md, comparacion-formularios.md, diagramas/)
```

## 4. Modelo de datos (Prisma)

- `User` (id, nombre, email único, passwordHash, rol: ADMIN | DOCENTE | ESTUDIANTE, createdAt)
- `Materia` (id, codigo único, nombre, creditos, docenteId → User)
- `Matricula` (id, estudianteId → User, materiaId → Materia, periodo, único por estudiante+materia+periodo)
- `Nota` (id, matriculaId → Matricula, tipo: PARCIAL1 | PARCIAL2 | FINAL, valor Decimal 0–10, registradaPorId, updatedAt)
- `Asistencia` (id, matriculaId, fecha, estado: PRESENTE | AUSENTE | ATRASO)
- `Notificacion` (id, usuarioId, titulo, mensaje, leida, estadoEntrega: PENDIENTE | ENTREGADA | FALLIDA, createdAt)
- `Anuncio` (id, titulo, contenido, publicadoEn) – fuente de la página ISR
- `AuditoriaNota` (id, notaId, usuarioId, valorAnterior, valorNuevo, fecha) – registro de solo agregar
- `WebhookEvento` (id del proveedor único, tipo, recibidoEn) – para idempotencia

`seed.ts`: 1 admin, 3 docentes, 20 estudiantes, 6 materias, matrículas, notas y asistencia realistas.
Usuarios de prueba documentados en el README (contraseñas solo de prueba).

## 5. Roles y permisos (RF-02, MON-03)

| Acción | ADMIN | DOCENTE | ESTUDIANTE |
| --- | --- | --- | --- |
| CRUD usuarios y materias | ✔ | ✘ | ✘ |
| Publicar anuncios | ✔ | ✘ | ✘ |
| Registrar/editar notas y asistencia | ✘ | ✔ solo sus materias | ✘ |
| Ver notas y asistencia | ✔ todas | ✔ sus materias | ✔ solo las propias |

Toda verificación se hace **en el servidor** (`src/server/authz.ts`), en cada route handler, server action y resolver.
Denegar por defecto. Respuesta 403 genérica.

## 6. Requisitos funcionales (deben cumplirse todos)

| Código | Implementación |
| --- | --- |
| RF-01 | Login/logout con Auth.js, sesión segura, rotación al iniciar sesión, expiración 1 h |
| RF-02 | 3 roles de la tabla anterior |
| RF-03 | CRUD completo de Usuario, Materia, Matrícula y Nota (relacionadas) |
| RF-04 | Formularios con Zod, mensajes de error accesibles, toasts de éxito/error |
| RF-05 | `/admin`: búsqueda por texto, filtros (rol, materia, periodo) y paginación en el servidor |
| RF-06 | `/dashboard`: promedio general, % asistencia, nº estudiantes, notas por materia (gráfico simple) |
| RF-07 | Consumo de API REST + notificación en tiempo real por WebSocket al publicar nota |
| RF-08 | Responsive: móvil (tablas → tarjetas), tablet y escritorio |
| RF-09 | Todo persistido en PostgreSQL |
| RF-10 | `error.tsx`, `not-found.tsx`, estados de error de TanStack Query, reintentos, mensajes de red |

## 7. Unidad 1 – Librerías

- **TanStack Query:** ≥2 `useQuery` (lista de estudiantes, notas por materia), ≥1 `useMutation` (crear/editar nota) con
  `invalidateQueries`, estados de carga y error visibles. Prefetch en servidor con `HydrationBoundary` en una página.
- **Tailwind:** uso sustancial y responsive (`sm: md: lg:`), tokens en `@theme`.
- **Zustand:** `ui-store` con tema (claro/oscuro), periodo seleccionado y sidebar; usado por ≥3 componentes; el periodo
  forma parte del `queryKey`. Nunca guardar datos del servidor en Zustand.
- **React Hook Form:** formulario de notas y formulario de asistencia, con Zod compartido con el servidor.
- **Formik:** `/demo/formik` (formulario de perfil) + `docs/comparacion-formularios.md` (re-renders medidos con React
  DevTools Profiler, tamaño de bundle, líneas de código, validación).
- **Chakra UI:** `/demo/chakra` con 3–4 componentes (Field, Dialog, Button) aislados.
- **MUI:** `/demo/mui` con tabla de reportes y tema personalizado (`createTheme` con color institucional).

## 8. Unidad 2 – Renderizado

| Página | Estrategia | Cómo se evidencia |
| --- | --- | --- |
| `/carreras` | SSG (`generateStaticParams` para `/carreras/[slug]`) | Mostrar "Generado en build: <fecha>" |
| `/anuncios` | ISR (`revalidate = 60` + `revalidateTag('anuncios')` al publicar) | Mostrar "Generado: <fecha>"; publicar anuncio y ver el cambio |
| `/estudiante/notas` | SSR (lee cookies → dinámica) | Mostrar "Renderizado en servidor: <fecha por petición>" |
| `/admin` | CSR (`"use client"` + TanStack Query) | Pestaña Network muestra las llamadas desde el navegador |
| `jamstack/` | Jamstack (`output: "export"`, consume `/api/public/materias`) | Carpeta `out/` desplegable en cualquier CDN |

`docs/renderizado.md`: dónde y cuándo se genera cada página, cómo se actualiza, hidratación, y App Router vs Pages Router
(incluir el equivalente con `getServerSideProps`/`getStaticProps` solo como explicación).

## 9. Unidad 3 – Comunicación

- **REST:** `/api/usuarios`, `/api/materias`, `/api/matriculas`, `/api/notas` (GET lista paginada, GET por id, POST, PATCH,
  DELETE), códigos HTTP correctos, `Cache-Control: private, no-store` en datos privados. Contrato en `docs/openapi.yaml`.
- **GraphQL:** `/api/graphql` (graphql-yoga). Query `notasPorEstudiante(estudianteId)` y Mutation `registrarNota(...)`.
  Límite de profundidad. Misma autorización que REST.
- **WebSocket:** `ws-server/` (puerto 8080). Autenticación con token firmado de corta duración en el handshake, verificación
  de origen, límite de tamaño. Al publicar una nota, la API avisa al ws-server y este notifica al estudiante (toast + contador).
  Reconexión con backoff en el cliente; fallback a polling.
- **Webhook:** `POST /api/webhooks/email`. Verifica firma HMAC-SHA256 (`x-signature`) con `crypto.timingSafeEqual`,
  timestamp ≤5 min, idempotencia con `WebhookEvento`, responde 200 rápido, actualiza `Notificacion.estadoEntrega`.
  Incluir `scripts/simular-webhook.ts` que firma y envía un evento de prueba (válido e inválido).
- **gRPC:** `services/grpc/notificaciones.proto` con `SendNotice` (unario) y `WatchDelivery` (server streaming).
  Dos procesos: `notas-service` (cliente) y `notificaciones-service` (servidor). Script `npm run grpc:demo`.
- **SOAP:** `services/soap/` expone `GetGrades(studentId)` con `academic.wsdl`; cliente de ejemplo `npm run soap:demo`.
  `docs/soap-wsdl.md` explica Envelope/Header/Body, operaciones, mensajes, binding y endpoint.

## 10. Unidad 4 – Seguridad (MON-01 a MON-08)

| Código | Control | Implementación |
| --- | --- | --- |
| MON-01 | Validación | Zod en cada route handler/server action/resolver |
| MON-02 | Autenticación | bcrypt (coste 12), rate limit en login (5/min por IP), sesión HttpOnly/Secure/SameSite |
| MON-03 | Autorización | `authz.ts`, verificación de rol y propiedad, 403 genérico |
| MON-04 | Inyección | Prisma / consultas parametrizadas; sin `dangerouslySetInnerHTML` |
| MON-05 | Información | Secretos en `.env`, nunca con prefijo `NEXT_PUBLIC_`; sin datos personales en URL ni logs |
| MON-06 | Errores | `lib/errors.ts`: respuestas `{error:"mensaje genérico"}`, detalles solo en logs del servidor |
| MON-07 | Navegador/API | CSP, HSTS, X-Content-Type-Options, Referrer-Policy en `next.config.ts`; CORS solo orígenes conocidos; CSRF por Auth.js + verificación de `Origin` |
| MON-08 | Dependencias | `npm audit` documentado, Dependabot en `.github/dependabot.yml`, lockfile |

`docs/matriz-owasp.md`: control → categoría OWASP Top 10:2025 (A01…A10) → archivo → prueba → resultado.
Pruebas automatizadas: estudiante intenta leer notas de otro (403), docente edita materia ajena (403), payload inválido (400),
login fuerza bruta (429), webhook con firma inválida (401), inyección SQL en búsqueda (sin efecto).

## 11. Unidad 5 – UI/UX

- Responsive + mobile-first (diseñar primero a 360 px), navegación inferior en móvil, sidebar en escritorio.
- Minimalismo: jerarquía clara, máximo 2 acciones principales por pantalla.
- Modo oscuro persistente (Zustand `persist` + clase `dark`).
- Microinteracciones: skeletons de carga, toasts de confirmación, botón deshabilitado al enviar; respetar `prefers-reduced-motion`.
- Accesibilidad WCAG 2.2 AA: contraste ≥4.5:1, labels, `aria-invalid`, `role="alert"`, foco visible, skip link, objetivos ≥24 px.
- Sistema de diseño: tokens (color, espaciado, radio) y componentes `Button, Input, Select, Card, Table, Alert, Badge, Modal, Toast`.
- IA: `/demo/ia` genera un comentario de rendimiento del estudiante. Si existe `AI_API_KEY` usa la API (Gemini); si no,
  reglas simples. Documentar limitaciones (puede equivocarse, no decide notas, no envía datos personales identificables).

## 12. Entregables de documentación (`docs/`)

1. `informe-tecnico.md`: problema, requisitos, arquitectura (diagrama), modelo de datos (diagrama ER), tecnologías, decisiones, pruebas, conclusiones.
2. `matriz-cumplimiento.md`: requisito → implementación → ruta del archivo → evidencia (captura o prueba).
3. `matriz-owasp.md` (sección 10).
4. `evidencia-pruebas.md`: casos, resultados, incidentes y correcciones.
5. Diagramas en Mermaid dentro de `docs/diagramas/`.

## 13. Reglas para el agente

- Trabajar en la rama indicada por el integrante; commits pequeños y descriptivos en español (`feat:`, `fix:`, `docs:`, `test:`).
- Al terminar cada tarea: ejecutar `npm run lint`, `npm run typecheck` y las pruebas relacionadas; corregir errores.
- Comentar en español las partes clave del código para que el integrante pueda explicarlas en la defensa.
- No tocar carpetas de otro integrante salvo que la tarea lo pida.

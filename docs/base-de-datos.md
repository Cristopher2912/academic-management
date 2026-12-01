# Database – Academic Management System

**Owner:** Sarith Chamorro (backend and integrations)
**Files:** `prisma/schema.prisma`, `prisma/seed.ts`, `src/lib/db.ts`

## 1. Technology

- **PostgreSQL 16:** relational database (RF-09: real persistence).
- **Prisma 6:** TypeScript ORM. From `schema.prisma` it generates the tables (migrations) and a typed client.
  Every Prisma query is **parameterized**, so user data is never mixed with the SQL (MON-04, OWASP A05 Injection).

## 2. Entity–relationship diagram

Model and field names are in Spanish because that is how they are defined in the schema: `Materia` (course),
`Matricula` (enrollment), `Nota` (grade), `Asistencia` (attendance), `Notificacion` (notification), `Carrera` (degree
program), `Anuncio` (announcement), `AuditoriaNota` (grade audit log), `WebhookEvento` (webhook event).

```mermaid
erDiagram
    User ||--o{ Materia : "teaches (teacher)"
    User ||--o{ Matricula : "enrolls (student)"
    User ||--o{ Nota : "records (teacher)"
    User ||--o{ Notificacion : receives
    User ||--o{ AuditoriaNota : "makes change"
    Carrera ||--o{ Materia : contains
    Materia ||--o{ Matricula : has
    Matricula ||--o{ Nota : has
    Matricula ||--o{ Asistencia : has
    Nota ||--o{ AuditoriaNota : "history"

    User {
        string id PK
        string nombre
        string email UK
        string passwordHash
        Rol rol
        boolean activo
    }
    Carrera {
        string id PK
        string slug UK
        string nombre
        int duracionSemestres
    }
    Materia {
        string id PK
        string codigo UK
        string nombre
        int creditos
        string docenteId FK
        string carreraId FK
    }
    Matricula {
        string id PK
        string estudianteId FK
        string materiaId FK
        string periodo
    }
    Nota {
        string id PK
        string matriculaId FK
        TipoNota tipo
        decimal valor
        string registradaPorId FK
    }
    Asistencia {
        string id PK
        string matriculaId FK
        date fecha
        EstadoAsistencia estado
    }
    Notificacion {
        string id PK
        string usuarioId FK
        string titulo
        boolean leida
        EstadoEntrega estadoEntrega
    }
    AuditoriaNota {
        string id PK
        string notaId FK
        string usuarioId FK
        decimal valorAnterior
        decimal valorNuevo
        string accion
    }
    Anuncio {
        string id PK
        string titulo
        datetime publicadoEn
    }
    WebhookEvento {
        string id PK
        string tipo
        datetime recibidoEn
    }
```

## 3. Design decisions (for the defense)

| Decision | Why |
| --- | --- |
| A single `User` model with a `rol` field | The three roles share the login; the role decides the permissions (RF-02). |
| `Matricula` between `User` and `Materia` | It is a many-to-many relation with its own data (the term); grades and attendance hang from it. |
| `@@unique([estudianteId, materiaId, periodo])` | Prevents enrolling the same student twice in the same course and term. |
| `@@unique([matriculaId, tipo])` on `Nota` | There is only one first partial, one second partial and one final per enrollment. |
| `valor Decimal(4,2)` | Grades go from 0.00 to 10.00; `Decimal` avoids `Float` rounding errors. |
| `passwordHash` with bcrypt (cost 12) | The password is never stored in plain text (OWASP A04, MON-02). |
| Append-only `AuditoriaNota` | Every grade change stores who, when, the previous value and the new one. If the grade is deleted, the audit record stays (`SetNull`). |
| `WebhookEvento` keyed by the provider's id | Providers retry webhooks; storing the id lets us ignore duplicates (idempotency). |
| `onDelete: Restrict` on the teacher of a `Materia` | A teacher who still teaches courses cannot be deleted. |
| Indexes on `rol`, `nombre`, `materiaId+periodo` | They speed up search, filters and pagination in the admin panel (RF-05). |
| `Carrera` and `Anuncio` | They feed the public pages `/carreras` (SSG) and `/anuncios` (ISR). |

## 4. How to create the database

### Option A: Neon (cloud, recommended for deployment)

1. Create a free account at https://neon.tech and a project named `gestion-academica`.
2. Copy the *connection string* (it starts with `postgresql://`).
3. Paste it into `.env` as `DATABASE_URL="..."`.

### Option B: Docker (local)

```bash
docker compose up -d
```

The `DATABASE_URL` in `.env.example` already points to that container.

### Create the tables and load the data

```bash
npm run db:migrate      # asks for a name: type "init"
npm run db:seed         # loads the seed data
npm run db:studio       # opens a visual browser at http://localhost:5555
```

## 5. Seed data

The seed deletes everything and always creates the same data (fixed random seed):

| Data | Amount |
| --- | --- |
| Administrator | 1 |
| Teachers | 3 |
| Students | 20 |
| Degree programs | 3 |
| Courses (7th semester, term 2026-2) | 6 |
| Enrollments (4 courses per student) | 80 |
| Grades (first and second partial) | 160 |
| Attendance records (8 classes per enrollment) | 640 |
| Announcements | 3 |

Password for every user: `SEED_PASSWORD` in `.env` (`Uce2026*Demo` by default). **For testing only.**

| Role | Name | Email |
| --- | --- | --- |
| Administrator | Administrador General | admin@uce.edu.ec |
| Teacher | María Fernández (Web Programming, Information Security) | mfernandez@uce.edu.ec |
| Teacher | Carlos Jaramillo (Databases, Networks) | cjaramillo@uce.edu.ec |
| Teacher | Lucía Villacís (Software Engineering II, Project Management) | lvillacis@uce.edu.ec |
| Student | Juan Pérez | jperez@uce.edu.ec |
| Student | Ana Guerrero | aguerrero@uce.edu.ec |
| Student | Luis Cevallos | lcevallos@uce.edu.ec |
| Student | (17 more) | first initial + last name @uce.edu.ec |

## 6. Using it from the code

```ts
import { db } from "@/lib/db";

// Parameterized query: Prisma sends studentId as a parameter, not as SQL text.
const notas = await db.nota.findMany({
  where: { matricula: { estudianteId: studentId } },
  include: { matricula: { include: { materia: true } } },
});
```

`db` is only used in server code (Server Components, Route Handlers, Server Actions), never in `"use client"`.

## 7. Likely defense questions

- **Why Prisma and not raw SQL?** Generated types, versioned migrations and parameterized queries by default.
- **What is a migration?** A versioned SQL file in `prisma/migrations` that moves the database from one state to the
  next; it is applied the same way on every computer and in production (`prisma migrate deploy`).
- **How is SQL injection prevented?** Prisma separates the query from the data. If manual SQL were needed, `db.$queryRaw`
  with templates also sends parameters.
- **Why the singleton in `db.ts`?** In development Next.js reloads modules; without the singleton a new connection would
  be opened each time until they run out.
- **How are grades related to students?** Indirectly: `User → Matricula → Nota`. That way a grade always belongs to a
  specific course and term.

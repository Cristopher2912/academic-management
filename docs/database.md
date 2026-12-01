# Database – Academic Management System

**Owner:** Sarith Chamorro (backend and integrations)
**Files:** `prisma/schema.prisma`, `prisma/seed.ts`, `src/lib/db.ts`

## 1. Technology

- **PostgreSQL 16:** relational database (RF-09: real persistence).
- **Prisma 6:** TypeScript ORM. From `schema.prisma` it generates the tables (migrations) and a typed client.
  Every Prisma query is **parameterized**, so user data is never mixed with the SQL (MON-04, OWASP A05 Injection).

## 2. Entity–relationship diagram

The English schema defines these models: `Course` (course),
`Enrollment` (enrollment), `Grade` (grade), `Attendance` (attendance), `Notification` (notification), `DegreeProgram` (degree
program), `Announcement` (announcement), `GradeAudit` (grade audit log), `WebhookEvent` (webhook event).

```mermaid
erDiagram
    User ||--o{ Course : "teaches (teacher)"
    User ||--o{ Enrollment : "enrolls (student)"
    User ||--o{ Grade : "records (teacher)"
    User ||--o{ Notification : receives
    User ||--o{ GradeAudit : "makes change"
    DegreeProgram ||--o{ Course : contains
    Course ||--o{ Enrollment : has
    Enrollment ||--o{ Grade : has
    Enrollment ||--o{ Attendance : has
    Grade ||--o{ GradeAudit : "history"

    User {
        string id PK
        string name
        string email UK
        string passwordHash
        Role role
        boolean active
    }
    DegreeProgram {
        string id PK
        string slug UK
        string name
        int durationSemesters
    }
    Course {
        string id PK
        string code UK
        string name
        int credits
        string teacherId FK
        string degreeProgramId FK
    }
    Enrollment {
        string id PK
        string studentId FK
        string courseId FK
        string period
    }
    Grade {
        string id PK
        string enrollmentId FK
        GradeType type
        decimal value
        string recordedById FK
    }
    Attendance {
        string id PK
        string enrollmentId FK
        date date
        AttendanceStatus state
    }
    Notification {
        string id PK
        string userId FK
        string title
        boolean read
        DeliveryStatus deliveryStatus
    }
    GradeAudit {
        string id PK
        string gradeId FK
        string userId FK
        decimal previousValue
        decimal newValue
        string action
    }
    Announcement {
        string id PK
        string title
        datetime publishedAt
    }
    WebhookEvent {
        string id PK
        string type
        datetime receivedAt
    }
```

## 3. Design decisions (for the defense)

| Decision | Why |
| --- | --- |
| A single `User` model with a `role` field | The three roles share the login; the role decides the permissions (RF-02). |
| `Enrollment` between `User` and `Course` | It is a many-to-many relation with its own data (the term); grades and attendance hang from it. |
| `@@unique([studentId, courseId, period])` | Prevents enrolling the same student twice in the same course and term. |
| `@@unique([enrollmentId, type])` on `Grade` | There is only one first partial, one second partial and one final per enrollment. |
| `value Decimal(4,2)` | Grades go from 0.00 to 10.00; `Decimal` avoids `Float` rounding errors. |
| `passwordHash` with bcrypt (cost 12) | The password is never stored in plain text (OWASP A04, MON-02). |
| Append-only `GradeAudit` | Every grade change stores who, when, the previous value and the new one. If the grade is deleted, the audit record stays (`SetNull`). |
| `WebhookEvent` keyed by the provider's id | Providers retry webhooks; storing the id lets us ignore duplicates (idempotency). |
| `onDelete: Restrict` on the teacher of a `Course` | A teacher who still teaches courses cannot be deleted. |
| Indexes on `role`, `name`, `courseId+period` | They speed up search, filters and pagination in the admin panel (RF-05). |
| `DegreeProgram` and `Announcement` | They feed the public pages `/degreePrograms` (SSG) and `/announcements` (ISR). |

## 4. How to create the database

### Option A: Neon (cloud)

1. Create an account at [Neon](https://neon.tech) and a project named `academic-management`.
2. Copy the *connection string* (it starts with `postgresql://`).
3. Paste it into `.env` as `DATABASE_URL="..."`.

### Option B: Docker (local)

```bash
docker compose up -d
```

The `DATABASE_URL` in `.env.example` already points to that container.

### Create the tables and load the data

```bash
npm run db:generate     # generate the typed client
npm run db:deploy       # apply the committed migration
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
| Administrator | General Administrator | admin@uce.edu.ec |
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
const grades = await db.grade.findMany({
  where: { enrollment: { studentId: studentId } },
  include: { enrollment: { include: { course: true } } },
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
- **How are grades related to students?** Indirectly: `User → Enrollment → Grade`. That way a grade always belongs to a
  specific course and term.

# Base de datos – Sistema de Gestión Académica

**Responsable:** Sarith Chamorro (backend e integraciones)
**Archivos:** `prisma/schema.prisma`, `prisma/seed.ts`, `src/lib/db.ts`

## 1. Tecnología

- **PostgreSQL 16:** base de datos relacional (RF-09: persistencia real).
- **Prisma 6:** ORM de TypeScript. A partir de `schema.prisma` genera las tablas (migraciones) y un cliente con tipos.
  Todas las consultas de Prisma son **parametrizadas**, por eso los datos del usuario nunca se mezclan con el SQL
  (MON-04, OWASP A05 Injection).

## 2. Diagrama entidad–relación

```mermaid
erDiagram
    User ||--o{ Materia : "dicta (docente)"
    User ||--o{ Matricula : "se matricula (estudiante)"
    User ||--o{ Nota : "registra (docente)"
    User ||--o{ Notificacion : recibe
    User ||--o{ AuditoriaNota : "realiza cambio"
    Carrera ||--o{ Materia : contiene
    Materia ||--o{ Matricula : tiene
    Matricula ||--o{ Nota : tiene
    Matricula ||--o{ Asistencia : tiene
    Nota ||--o{ AuditoriaNota : "historial"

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

## 3. Decisiones de diseño (para la defensa)

| Decisión | Por qué |
| --- | --- |
| Un solo modelo `User` con campo `rol` | Los tres roles comparten login; el rol decide los permisos (RF-02). |
| `Matricula` entre `User` y `Materia` | Es una relación muchos a muchos con datos propios (periodo); de ella cuelgan notas y asistencia. |
| `@@unique([estudianteId, materiaId, periodo])` | Impide matricular dos veces al mismo estudiante en la misma materia y periodo. |
| `@@unique([matriculaId, tipo])` en `Nota` | Solo hay un Parcial 1, un Parcial 2 y un Final por matrícula. |
| `valor Decimal(4,2)` | Las notas van de 0.00 a 10.00; `Decimal` evita errores de redondeo de `Float`. |
| `passwordHash` con bcrypt (coste 12) | La contraseña nunca se guarda en texto plano (OWASP A04, MON-02). |
| `AuditoriaNota` de solo agregar | Cada cambio de nota guarda quién, cuándo, valor anterior y nuevo. Si se borra la nota, la auditoría queda (`SetNull`). |
| `WebhookEvento` con el id del proveedor como clave | Los proveedores reintentan los webhooks; guardar el id permite ignorar duplicados (idempotencia). |
| `onDelete: Restrict` en docente de `Materia` | No se puede borrar un docente que todavía dicta materias. |
| Índices en `rol`, `nombre`, `materiaId+periodo` | Aceleran la búsqueda, los filtros y la paginación del panel admin (RF-05). |
| `Carrera` y `Anuncio` | Son la fuente de las páginas públicas `/carreras` (SSG) y `/anuncios` (ISR). |

## 4. Cómo crear la base de datos

### Opción A: Neon (en la nube, recomendado para desplegar)

1. Crear una cuenta gratis en https://neon.tech y un proyecto llamado `gestion-academica`.
2. Copiar la *connection string* (empieza con `postgresql://`).
3. Pegarla en `.env` como `DATABASE_URL="..."`.

### Opción B: Docker (local)

```bash
docker compose up -d
```

La `DATABASE_URL` de `.env.example` ya apunta a ese contenedor.

### Crear tablas y cargar datos

```bash
npm run db:migrate      # pide un nombre: escribir "init"
npm run db:seed         # carga los datos de prueba
npm run db:studio       # abre un explorador visual en http://localhost:5555
```

## 5. Datos de prueba

El seed borra todo y crea siempre los mismos datos (semilla fija):

| Dato | Cantidad |
| --- | --- |
| Administrador | 1 |
| Docentes | 3 |
| Estudiantes | 20 |
| Carreras | 3 |
| Materias (7.º semestre, periodo 2026-2) | 6 |
| Matrículas (4 materias por estudiante) | 80 |
| Notas (Parcial 1 y Parcial 2) | 160 |
| Asistencias (8 clases por matrícula) | 640 |
| Anuncios | 3 |

Contraseña de todos: `SEED_PASSWORD` de `.env` (por defecto `Uce2026*Demo`). **Solo para pruebas.**

| Rol | Nombre | Correo |
| --- | --- | --- |
| Administrador | Administrador General | admin@uce.edu.ec |
| Docente | María Fernández (Programación Web, Seguridad Informática) | mfernandez@uce.edu.ec |
| Docente | Carlos Jaramillo (Bases de Datos, Redes) | cjaramillo@uce.edu.ec |
| Docente | Lucía Villacís (Ingeniería de Software II, Gestión de Proyectos) | lvillacis@uce.edu.ec |
| Estudiante | Juan Pérez | jperez@uce.edu.ec |
| Estudiante | Ana Guerrero | aguerrero@uce.edu.ec |
| Estudiante | Luis Cevallos | lcevallos@uce.edu.ec |
| Estudiante | (17 más) | inicial del nombre + apellido @uce.edu.ec |

## 6. Uso desde el código

```ts
import { db } from "@/lib/db";

// Consulta parametrizada: Prisma envía studentId como parámetro, no como texto del SQL.
const notas = await db.nota.findMany({
  where: { matricula: { estudianteId: studentId } },
  include: { matricula: { include: { materia: true } } },
});
```

`db` solo se usa en código de servidor (Server Components, Route Handlers, Server Actions), nunca en `"use client"`.

## 7. Preguntas probables en la defensa

- **¿Por qué Prisma y no SQL directo?** Tipos generados, migraciones versionadas y consultas parametrizadas por defecto.
- **¿Qué es una migración?** Un archivo SQL versionado en `prisma/migrations` que lleva la BD de un estado al siguiente; se
  aplica igual en todas las computadoras y en producción (`prisma migrate deploy`).
- **¿Cómo se evita la inyección SQL?** Prisma separa la consulta de los datos. Si hiciera falta SQL manual, se usa
  `db.$queryRaw` con plantillas, que también envía parámetros.
- **¿Por qué el singleton en `db.ts`?** En desarrollo Next.js recarga módulos; sin singleton se abriría una conexión nueva
  cada vez y se agotarían.
- **¿Qué relación hay entre notas y estudiantes?** Indirecta: `User → Matricula → Nota`. Así una nota siempre pertenece a
  una materia y un periodo concretos.

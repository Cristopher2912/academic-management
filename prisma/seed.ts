/**
 * Seed data – Academic Management System
 * Owner: Sarith Chamorro
 *
 * Usage: npm run db:seed
 * Deletes the existing data and recreates a realistic, reproducible data set:
 * 1 admin, 3 teachers, 20 students, 3 degree programs, 6 courses,
 * 80 enrollments, 160 grades, 640 attendance records, announcements and notifications.
 *
 * The names, courses and announcements stay in Spanish because they are the
 * university's real content. Passwords are for TESTING ONLY and are stored as bcrypt hashes.
 */
import { PrismaClient, Rol, TipoNota, EstadoAsistencia } from "@prisma/client";
import type { Materia, User } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const PERIODO = "2026-2";

// Pseudo-random generator with a fixed seed: the seed always produces the same data.
function crearAleatorio(semilla: number) {
  let s = semilla;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}
const aleatorio = crearAleatorio(2026);

const docentes = [
  { nombre: "María Fernández", email: "mfernandez@uce.edu.ec" },
  { nombre: "Carlos Jaramillo", email: "cjaramillo@uce.edu.ec" },
  { nombre: "Lucía Villacís", email: "lvillacis@uce.edu.ec" },
];

const estudiantes = [
  "Juan Pérez", "Ana Guerrero", "Luis Cevallos", "Daniela Andrade", "Mateo Salazar",
  "Valeria Paredes", "Sebastián Torres", "Camila Ortiz", "Andrés Morales", "Gabriela Vega",
  "Diego Castillo", "Paula Herrera", "José Benítez", "Sofía Montalvo", "Kevin Ruiz",
  "Mishel Calderón", "Bryan Quishpe", "Karla Cárdenas", "Esteban Yánez", "Doménica Tapia",
];

// Email built from the name: "Juan Pérez" → "jperez@uce.edu.ec"
function correoDe(nombre: string) {
  const [primero, apellido] = nombre
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .split(" ");
  return `${primero[0]}${apellido}@uce.edu.ec`;
}

const carreras = [
  {
    slug: "sistemas-de-informacion",
    nombre: "Ingeniería en Sistemas de Información",
    descripcion: "Forma profesionales en desarrollo de software, bases de datos, redes y gestión de tecnologías de la información.",
    duracionSemestres: 9,
    modalidad: "Presencial",
  },
  {
    slug: "pedagogia-informatica",
    nombre: "Pedagogía de las Ciencias Experimentales – Informática",
    descripcion: "Prepara docentes capaces de integrar la informática y las tecnologías digitales en los procesos de enseñanza.",
    duracionSemestres: 8,
    modalidad: "Presencial",
  },
  {
    slug: "computacion",
    nombre: "Computación",
    descripcion: "Estudia los fundamentos teóricos de la computación, algoritmos, inteligencia artificial y sistemas distribuidos.",
    duracionSemestres: 9,
    modalidad: "Híbrida",
  },
];

// docente = index in the docentes (teachers) array
const materias = [
  { codigo: "PW-701", nombre: "Programación Web", creditos: 4, docente: 0 },
  { codigo: "BD-702", nombre: "Bases de Datos Avanzadas", creditos: 4, docente: 1 },
  { codigo: "IS-703", nombre: "Ingeniería de Software II", creditos: 4, docente: 2 },
  { codigo: "RC-704", nombre: "Redes y Comunicaciones", creditos: 3, docente: 1 },
  { codigo: "SI-705", nombre: "Seguridad Informática", creditos: 3, docente: 0 },
  { codigo: "GP-706", nombre: "Gestión de Proyectos de TI", creditos: 3, docente: 2 },
];

const anuncios = [
  {
    titulo: "Inicio de clases del periodo 2026-2",
    contenido: "Las clases del periodo 2026-2 iniciaron el 5 de octubre. Revisa tu horario en la plataforma.",
    publicadoEn: new Date("2026-10-01T09:00:00-05:00"),
  },
  {
    titulo: "Publicación de notas del primer parcial",
    contenido: "Las notas del primer parcial ya están disponibles en la sección Mis notas.",
    publicadoEn: new Date("2026-11-10T10:00:00-05:00"),
  },
  {
    titulo: "Feria de proyectos de Programación Web",
    contenido: "Los grupos de séptimo semestre presentarán sus aplicaciones web en la feria de proyectos.",
    publicadoEn: new Date("2026-11-25T08:30:00-05:00"),
  },
];

// Grade between 5.00 and 10.00 with two decimals.
const notaAleatoria = () => Math.round((5 + aleatorio() * 5) * 100) / 100;

function estadoAsistenciaAleatorio(): EstadoAsistencia {
  const r = aleatorio();
  if (r < 0.82) return EstadoAsistencia.PRESENTE;
  if (r < 0.92) return EstadoAsistencia.ATRASO;
  return EstadoAsistencia.AUSENTE;
}

async function main() {
  console.log("Clearing previous data...");
  // Reverse dependency order so no foreign keys are violated.
  await prisma.auditoriaNota.deleteMany();
  await prisma.webhookEvento.deleteMany();
  await prisma.notificacion.deleteMany();
  await prisma.asistencia.deleteMany();
  await prisma.nota.deleteMany();
  await prisma.matricula.deleteMany();
  await prisma.materia.deleteMany();
  await prisma.carrera.deleteMany();
  await prisma.anuncio.deleteMany();
  await prisma.user.deleteMany();

  const password = process.env.SEED_PASSWORD ?? "Uce2026*Demo";
  const passwordHash = await bcrypt.hash(password, 12); // cost 12 (MON-02)

  console.log("Creating users...");
  await prisma.user.create({
    data: { nombre: "Administrador General", email: "admin@uce.edu.ec", passwordHash, rol: Rol.ADMIN },
  });

  const docentesCreados: User[] = [];
  for (const d of docentes) {
    docentesCreados.push(await prisma.user.create({ data: { ...d, passwordHash, rol: Rol.DOCENTE } }));
  }

  await prisma.user.createMany({
    data: estudiantes.map((nombre) => ({ nombre, email: correoDe(nombre), passwordHash, rol: Rol.ESTUDIANTE })),
  });
  const estudiantesCreados = await prisma.user.findMany({ where: { rol: Rol.ESTUDIANTE }, orderBy: { email: "asc" } });

  console.log("Creating degree programs and courses...");
  const carreraSistemas = await prisma.carrera.create({ data: carreras[0] });
  await prisma.carrera.createMany({ data: carreras.slice(1) });

  const materiasCreadas: Materia[] = [];
  for (const m of materias) {
    materiasCreadas.push(
      await prisma.materia.create({
        data: {
          codigo: m.codigo,
          nombre: m.nombre,
          creditos: m.creditos,
          semestre: 7,
          docenteId: docentesCreados[m.docente].id,
          carreraId: carreraSistemas.id,
        },
      }),
    );
  }

  console.log("Creating enrollments...");
  // Each student enrolls in 4 of the 6 courses (rotating), so every course has students.
  const datosMatriculas = estudiantesCreados.flatMap((est, i) =>
    [0, 1, 2, 3].map((k) => ({
      estudianteId: est.id,
      materiaId: materiasCreadas[(i + k) % materiasCreadas.length].id,
      periodo: PERIODO,
    })),
  );
  await prisma.matricula.createMany({ data: datosMatriculas });
  const matriculas = await prisma.matricula.findMany({ include: { materia: true } });

  console.log("Creating grades and attendance...");
  const datosNotas = matriculas.flatMap((mat) =>
    [TipoNota.PARCIAL1, TipoNota.PARCIAL2].map((tipo) => ({
      matriculaId: mat.id,
      tipo,
      valor: notaAleatoria(),
      registradaPorId: mat.materia.docenteId,
    })),
  );
  await prisma.nota.createMany({ data: datosNotas });

  // 8 classes, one per week, starting Monday, October 5, 2026.
  const fechas = Array.from({ length: 8 }, (_, i) => new Date(Date.UTC(2026, 9, 5 + i * 7)));
  const datosAsistencia = matriculas.flatMap((mat) =>
    fechas.map((fecha) => ({ matriculaId: mat.id, fecha, estado: estadoAsistenciaAleatorio() })),
  );
  await prisma.asistencia.createMany({ data: datosAsistencia });

  console.log("Creating announcements and notifications...");
  await prisma.anuncio.createMany({ data: anuncios });

  await prisma.notificacion.createMany({
    data: estudiantesCreados.slice(0, 5).map((est) => ({
      usuarioId: est.id,
      titulo: "Grade published",
      mensaje: "Your Partial 2 grade in Programación Web was published.",
      estadoEntrega: "ENTREGADA" as const,
    })),
  });

  console.log("Done:");
  console.log(`  Users: ${await prisma.user.count()}`);
  console.log(`  Courses: ${materiasCreadas.length} | Enrollments: ${matriculas.length}`);
  console.log(`  Grades: ${datosNotas.length} | Attendance: ${datosAsistencia.length}`);
  console.log(`  Test password for every user: ${password}`);
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

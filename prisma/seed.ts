/**
 * Academic Management reproducible demo data — Sarith Chamorro.
 * Usage: npm run db:seed
 * Replaces existing data with 1 administrator, 3 teachers, 20 students, 3 degree programs,
 * 6 courses, 80 enrollments, 160 grades, 640 attendance records, announcements, and notifications.
 * Demo passwords are stored as bcrypt hashes.
 */
import { PrismaClient, Role, GradeType, AttendanceStatus } from "@prisma/client";
import type { Course, User } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();
const PERIOD = "2026-2";

// Fixed-seed pseudorandom generator: each run produces the same data.
function createRandom(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}
const random = createRandom(2026);

const teachers = [
  { name: "María Fernández", email: "mfernandez@uce.edu.ec" },
  { name: "Carlos Jaramillo", email: "cjaramillo@uce.edu.ec" },
  { name: "Lucía Villacís", email: "lvillacis@uce.edu.ec" },
];

const students = [
  "Juan Pérez", "Ana Guerrero", "Luis Cevallos", "Daniela Andrade", "Mateo Salazar",
  "Valeria Paredes", "Sebastián Torres", "Camila Ortiz", "Andrés Morales", "Gabriela Vega",
  "Diego Castillo", "Paula Herrera", "José Benítez", "Sofía Montalvo", "Kevin Ruiz",
  "Mishel Calderón", "Bryan Quishpe", "Karla Cárdenas", "Esteban Yánez", "Doménica Tapia",
];

// Email derived from the name: "Juan Pérez" → "jperez@uce.edu.ec"
function emailFromName(name: string) {
  const [firstName, lastName] = name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .split(" ");
  return `${firstName[0]}${lastName}@uce.edu.ec`;
}

const degreePrograms = [
  {
    slug: "information-systems",
    name: "Information Systems",
    description: "Trains professionals in software development, databases, networks, and information technology management.",
    durationSemesters: 9,
    modality: "On campus",
  },
  {
    slug: "computing-education",
    name: "Computing Education",
    description: "Prepares teachers to integrate computing and digital technologies into teaching.",
    durationSemesters: 8,
    modality: "On campus",
  },
  {
    slug: "computer-science",
    name: "Computer Science",
    description: "Studies the theoretical foundations of computing, algorithms, artificial intelligence, and distributed systems.",
    durationSemesters: 9,
    modality: "Hybrid",
  },
];

// teacher is the index in the teachers array
const courses = [
  { code: "PW-701", name: "Web Programming", credits: 4, teacher: 0 },
  { code: "BD-702", name: "Advanced Databases", credits: 4, teacher: 1 },
  { code: "IS-703", name: "Software Engineering II", credits: 4, teacher: 2 },
  { code: "RC-704", name: "Networks and Communications", credits: 3, teacher: 1 },
  { code: "SI-705", name: "Information Security", credits: 3, teacher: 0 },
  { code: "GP-706", name: "IT Project Management", credits: 3, teacher: 2 },
];

const announcements = [
  {
    title: "Classes begin for the 2026-2 period",
    content: "Classes for the 2026-2 period began on October 5. Check your schedule on the platform.",
    publishedAt: new Date("2026-10-01T09:00:00-05:00"),
  },
  {
    title: "Midterm 1 grades published",
    content: "Midterm 1 grades are now available in My Grades.",
    publishedAt: new Date("2026-11-10T10:00:00-05:00"),
  },
  {
    title: "Web Programming project fair",
    content: "Seventh semester groups will present their web applications at the project fair.",
    publishedAt: new Date("2026-11-25T08:30:00-05:00"),
  },
];

// Grade between 5.00 and 10.00 with two decimal places.
const randomGrade = () => Math.round((5 + random() * 5) * 100) / 100;

function randomAttendanceStatus(): AttendanceStatus {
  const r = random();
  if (r < 0.82) return AttendanceStatus.PRESENT;
  if (r < 0.92) return AttendanceStatus.LATE;
  return AttendanceStatus.ABSENT;
}

async function main() {
  console.log("Clearing existing data...");
  // Delete in reverse dependency order to preserve foreign key constraints.
  await prisma.gradeAudit.deleteMany();
  await prisma.webhookEvent.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.attendance.deleteMany();
  await prisma.grade.deleteMany();
  await prisma.enrollment.deleteMany();
  await prisma.course.deleteMany();
  await prisma.degreeProgram.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.user.deleteMany();

  const password = process.env.SEED_PASSWORD ?? "Uce2026*Demo";
  const passwordHash = await bcrypt.hash(password, 12); // cost 12 (MON-02)

  console.log("Creating users...");
  await prisma.user.create({
    data: { name: "General Administrator", email: "admin@uce.edu.ec", passwordHash, role: Role.ADMIN },
  });

  const createdTeachers: User[] = [];
  for (const d of teachers) {
    createdTeachers.push(await prisma.user.create({ data: { ...d, passwordHash, role: Role.TEACHER } }));
  }

  await prisma.user.createMany({
    data: students.map((name) => ({ name, email: emailFromName(name), passwordHash, role: Role.STUDENT })),
  });
  const createdStudents = await prisma.user.findMany({ where: { role: Role.STUDENT }, orderBy: { email: "asc" } });

  console.log("Creating degree programs and courses...");
  const systemsProgram = await prisma.degreeProgram.create({ data: degreePrograms[0] });
  await prisma.degreeProgram.createMany({ data: degreePrograms.slice(1) });

  const createdCourses: Course[] = [];
  for (const m of courses) {
    createdCourses.push(
      await prisma.course.create({
        data: {
          code: m.code,
          name: m.name,
          credits: m.credits,
          semester: 7,
          teacherId: createdTeachers[m.teacher].id,
          degreeProgramId: systemsProgram.id,
        },
      }),
    );
  }

  console.log("Creating enrollments...");
  // Each student enrolls in four of six rotating courses, so every course has students.
  const enrollmentData = createdStudents.flatMap((est, i) =>
    [0, 1, 2, 3].map((k) => ({
      studentId: est.id,
      courseId: createdCourses[(i + k) % createdCourses.length].id,
      period: PERIOD,
    })),
  );
  await prisma.enrollment.createMany({ data: enrollmentData });
  const enrollments = await prisma.enrollment.findMany({ include: { course: true } });

  console.log("Creating grades and attendance records...");
  const gradeData = enrollments.flatMap((mat) =>
    [GradeType.MIDTERM1, GradeType.MIDTERM2].map((type) => ({
      enrollmentId: mat.id,
      type,
      value: randomGrade(),
      recordedById: mat.course.teacherId,
    })),
  );
  await prisma.grade.createMany({ data: gradeData });

  // Eight weekly classes starting Monday, October 5, 2026.
  const dates = Array.from({ length: 8 }, (_, i) => new Date(Date.UTC(2026, 9, 5 + i * 7)));
  const attendanceData = enrollments.flatMap((mat) =>
    dates.map((date) => ({ enrollmentId: mat.id, date, state: randomAttendanceStatus() })),
  );
  await prisma.attendance.createMany({ data: attendanceData });

  console.log("Creating announcements and notifications...");
  await prisma.announcement.createMany({ data: announcements });

  await prisma.notification.createMany({
    data: createdStudents.slice(0, 5).map((est) => ({
      userId: est.id,
      title: "Grade published",
      message: "Your Midterm 2 grade for Web Programming was published.",
      deliveryStatus: "DELIVERED" as const,
    })),
  });

  console.log("Done:");
  console.log(`  Users: ${await prisma.user.count()}`);
  console.log(`  Courses: ${createdCourses.length} | Enrollments: ${enrollments.length}`);
  console.log(`  Grades: ${gradeData.length} | Attendance records: ${attendanceData.length}`);
  console.log(`  Test password for all users: ${password}`);
}

main()
  .catch((e) => {
    console.error("Seed error:", e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());

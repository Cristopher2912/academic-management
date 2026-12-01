/**
 * Academic performance assistant — Milisen Narváez.
 * Produces summary, strengths, alerts, and recommendations.
 * With AI_API_KEY, Gemini runs on the server and its JSON output is validated with Zod.
 * Without a key, on failure, or after a 10 second timeout, uses rules based on real data.
 * Only course names, grades, and percentages are sent to AI; names, emails, and IDs remain private.
 * Course grades average Midterm 1, Midterm 2, and Final; the passing grade is 7/10 (PASSING_GRADE).
 */
import { z } from "zod";
import { db } from "@/lib/db";

const PASSING_GRADE = 7;

export type CourseSummary = {
  course: string;
  midterm1: number | null;
  midterm2: number | null;
  final: number | null;
  average: number;
  attendance: number;
  absences: number;
};

export type AcademicSummary = {
  courses: CourseSummary[];
  overallAverage: number;
  overallAttendance: number;
};

export type Analysis = {
  summary: string;
  strengths: string[];
  alerts: string[];
  recommendations: string[];
};

const average = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const f2 = (n: number) => n.toFixed(2);

export async function studentSummary(studentId: string): Promise<AcademicSummary> {
  const enrollments = await db.enrollment.findMany({
    where: { studentId },
    include: {
      course: { select: { name: true } },
      grades: { select: { type: true, value: true } },
      attendanceRecords: { select: { state: true } },
    },
    orderBy: { course: { code: "asc" } },
  });

  const courses = enrollments.map((m) => {
    const grade = (type: string) => {
      const n = m.grades.find((x) => x.type === type);
      return n ? Number(n.value) : null;
    };
    const values = m.grades.map((n) => Number(n.value));
    const absences = m.attendanceRecords.filter((a) => a.state === "ABSENT").length;
    return {
      course: m.course.name,
      midterm1: grade("MIDTERM1"),
      midterm2: grade("MIDTERM2"),
      final: grade("FINAL"),
      average: average(values),
      attendance: m.attendanceRecords.length ? Math.round(((m.attendanceRecords.length - absences) / m.attendanceRecords.length) * 100) : 100,
      absences,
    };
  });

  return {
    courses,
    overallAverage: average(courses.map((m) => m.average)),
    overallAttendance: Math.round(average(courses.map((m) => m.attendance))),
  };
}

/** Minimum Final grade required to pass when no Final grade has been recorded. */
function requiredFinalGrade(m: CourseSummary): number | null {
  if (m.final !== null || m.midterm1 === null || m.midterm2 === null) return null;
  return PASSING_GRADE * 3 - m.midterm1 - m.midterm2;
}

/** Rules engine: complete analysis without AI. */
export function analyzeWithRules(r: AcademicSummary): Analysis {
  const passingCourses = r.courses.filter((m) => m.average >= PASSING_GRADE);
  const level =
    r.overallAverage >= 9 ? "excellent" : r.overallAverage >= 8 ? "very good" : r.overallAverage >= PASSING_GRADE ? "good" : "at risk";

  const summary =
    `Your overall average is ${f2(r.overallAverage)}/10, and your performance is ${level}. ` +
    `You are passing ${passingCourses.length} of ${r.courses.length} courses and your average attendance is ${r.overallAttendance}%.`;

  const strengths: string[] = [];
  const alerts: string[] = [];
  const recommendations: string[] = [];

  const sortedRows = [...r.courses].sort((a, b) => b.average - a.average);
  const best = sortedRows[0];
  if (best) strengths.push(`Your strongest course is ${best.course}, with an average of ${f2(best.average)}.`);

  for (const m of r.courses) {
    const trend = m.midterm1 !== null && m.midterm2 !== null ? m.midterm2 - m.midterm1 : 0;

    if (m !== best && m.average >= 8.5) strengths.push(`Very good performance in ${m.course} (${f2(m.average)}).`);
    if (trend >= 0.5) {
      strengths.push(`You improved in ${m.course}: your grade rose from ${f2(m.midterm1!)} to ${f2(m.midterm2!)} between midterms.`);
    }

    if (m.average < PASSING_GRADE) {
      alerts.push(`${m.course} is below ${PASSING_GRADE} (average ${f2(m.average)}).`);
      const required = requiredFinalGrade(m);
      if (required !== null && required <= 10) {
        recommendations.push(`To pass ${m.course}, you need at least ${f2(Math.max(0, required))} on the final exam.`);
      } else if (required !== null) {
        recommendations.push(`The final exam alone cannot bring ${m.course} to a passing grade. Talk to your teacher about recovery options.`);
      }
    }
    if (trend <= -0.75) {
      alerts.push(`Your grade in ${m.course} dropped from ${f2(m.midterm1!)} to ${f2(m.midterm2!)} between midterms.`);
      recommendations.push(`Review the Midterm 2 topics for ${m.course} and discuss your mistakes with your teacher.`);
    }
    if (m.attendance < 80) {
      alerts.push(`Low attendance in ${m.course}: ${m.attendance}% (${m.absences} absences).`);
      recommendations.push(`Prioritize attending ${m.course}; absences often affect grades.`);
    }
  }

  if (r.overallAttendance >= 90) strengths.push(`Your attendance is consistent (${r.overallAttendance}%).`);

  if (alerts.length === 0) {
    recommendations.push("Keep up your study routine and prepare for the final exam early.");
    if (r.overallAverage >= 8.5) recommendations.push("Your performance could help you support classmates as a peer tutor.");
  } else {
    recommendations.push("Create a weekly schedule that gives more time to courses with alerts.");
    recommendations.push("Use tutoring sessions and your teachers’ office hours.");
  }

  return { summary, strengths, alerts, recommendations };
}

const analysisSchema = z.object({
  summary: z.string().min(10).max(600),
  strengths: z.array(z.string().max(300)).max(6),
  alerts: z.array(z.string().max(300)).max(6),
  recommendations: z.array(z.string().max(300)).min(1).max(6),
});

export async function generateAnalysis(r: AcademicSummary): Promise<Analysis & { source: "ai" | "rules" }> {
  const key = process.env.AI_API_KEY;
  if (!key) return { ...analyzeWithRules(r), source: "rules" };

  const model = process.env.AI_MODEL ?? "gemini-2.5-flash";
  const grade = (n: number | null) => (n === null ? "not recorded" : f2(n));
  const data = r.courses
    .map(
      (m) =>
        `- ${m.course}: Midterm 1 ${grade(m.midterm1)}, Midterm 2 ${grade(m.midterm2)}, Final ${grade(m.final)}, ` +
        `average ${f2(m.average)}, attendance ${m.attendance}% (${m.absences} absences)`,
    )
    .join("\n");

  const prompt = `You are a university academic tutor in Ecuador. Analyze the ANONYMOUS data for a student.
Rules: a course grade is the average of Midterm 1, Midterm 2, and Final; the passing grade is ${PASSING_GRADE}/10.
Write in English, addressing the student as you, in a friendly, specific tone without inventing data.
If the Final is missing and a course is below ${PASSING_GRADE}, calculate the minimum grade needed on the Final.
Respond ONLY with JSON in this shape:
{"summary": "2 or 3 sentences", "strengths": ["..."], "alerts": ["..."], "recommendations": ["specific actions"]}
At most 5 items per list.

Overall average: ${f2(r.overallAverage)}. Overall attendance: ${r.overallAttendance}%.
${data}`;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0.4 },
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) throw new Error(`AI responded with ${response.status}`);
    const json = await response.json();
    const text: string | undefined = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) throw new Error("AI returned no text");
    // Validate AI output structure and length before using it.
    return { ...analysisSchema.parse(JSON.parse(text)), source: "ai" };
  } catch (error) {
    console.warn("[ai] using the rules engine:", (error as Error).message);
    return { ...analyzeWithRules(r), source: "rules" };
  }
}

import { describe, expect, it } from "vitest";
import { courseCreateSchema, courseUpdateSchema } from "@/lib/validation/courses";
import { enrollmentCreateSchema } from "@/lib/validation/enrollments";
import { announcementCreateSchema } from "@/lib/validation/announcements";

describe("Course validation", () => {
  const base = { code: "pw-701", name: "Web Programming", credits: "4", semester: "7", teacherId: "cm1teacher" };

  it("normalizes the code to uppercase and coerces numeric fields", () => {
    const course = courseCreateSchema.parse(base);
    expect(course.code).toBe("PW-701");
    expect(course.credits).toBe(4);
    expect(course.semester).toBe(7);
  });
  it.each(["PW701", "P-701", "PROGR-701", "PW-70"])("rejects the code format %s", (code) => {
    expect(courseCreateSchema.safeParse({ ...base, code }).success).toBe(false);
  });
  it("rejects credits outside 1 to 10", () => {
    expect(courseCreateSchema.safeParse({ ...base, credits: 11 }).success).toBe(false);
  });
  it("rejects an update with no changes", () => {
    expect(courseUpdateSchema.safeParse({}).success).toBe(false);
  });
  it("accepts a partial update", () => {
    expect(courseUpdateSchema.parse({ credits: "3" })).toEqual({ credits: 3 });
  });
});

describe("Enrollment validation", () => {
  const base = { studentId: "cm1student", courseId: "cm1course" };

  it("accepts the 2026-2 period", () => {
    expect(enrollmentCreateSchema.safeParse({ ...base, period: "2026-2" }).success).toBe(true);
  });
  it.each(["2026-3", "2026", "26-1"])("rejects the period %s", (period) => {
    expect(enrollmentCreateSchema.safeParse({ ...base, period }).success).toBe(false);
  });
  it("rejects identifiers containing injection characters", () => {
    expect(enrollmentCreateSchema.safeParse({ ...base, studentId: "1' OR '1'='1", period: "2026-2" }).success).toBe(false);
  });
});

describe("Announcement validation", () => {
  it("trims and accepts a valid announcement", () => {
    expect(announcementCreateSchema.parse({ title: "  Exam week  ", content: "Final exams start on Monday." }).title).toBe("Exam week");
  });
  it("rejects a title shorter than 5 characters", () => {
    expect(announcementCreateSchema.safeParse({ title: "Hi", content: "Final exams start on Monday." }).success).toBe(false);
  });
});

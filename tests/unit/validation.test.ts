
import { describe, expect, it } from "vitest";
import { gradeCreateSchema } from "@/lib/validation/grades";
import { userCreateSchema } from "@/lib/validation/users";
import { attendanceCreateSchema } from "@/lib/validation/attendance";
import { loginSchema } from "@/lib/validation/auth";
import { listSchema } from "@/lib/validation/common";

describe("Grade validation", () => {
  const base = { enrollmentId: "cm123abc", type: "MIDTERM1" };

  it("accepts a valid grade with two decimal places", () => {
    expect(gradeCreateSchema.parse({ ...base, value: "8.75" }).value).toBe(8.75);
  });
  it.each([-1, 10.01, 15])("rejects out-of-range grade %s", (value) => {
    expect(gradeCreateSchema.safeParse({ ...base, value }).success).toBe(false);
  });
  it("rejects more than two decimal places", () => {
    expect(gradeCreateSchema.safeParse({ ...base, value: 8.123 }).success).toBe(false);
  });
  it("rejects an unknown grade type", () => {
    expect(gradeCreateSchema.safeParse({ ...base, type: "EXTRA", value: 9 }).success).toBe(false);
  });
  it("rejects identifiers containing injection characters", () => {
    expect(gradeCreateSchema.safeParse({ ...base, enrollmentId: "1' OR '1'='1", value: 9 }).success).toBe(false);
  });
});

describe("User and login validation", () => {
  it("requires a password containing letters and numbers", () => {
    const r = userCreateSchema.safeParse({ name: "Ana", email: "ana@uce.edu.ec", password: "lettersOnly", role: "STUDENT" });
    expect(r.success).toBe(false);
  });
  it("normalizes email addresses to lowercase", () => {
    expect(loginSchema.parse({ email: "  JPerez@UCE.edu.ec ", password: "Uce2026*Demo" }).email).toBe("jperez@uce.edu.ec");
  });
  it("rejects unknown roles and self-assigned SUPERADMIN", () => {
    const r = userCreateSchema.safeParse({ name: "Ana", email: "ana@uce.edu.ec", password: "Password1234", role: "SUPERADMIN" });
    expect(r.success).toBe(false);
  });
});

describe("Attendance and pagination validation", () => {
  it("rejects an invalid date format", () => {
    const r = attendanceCreateSchema.safeParse({ courseId: "cm1", date: "05/10/2026", entries: [{ enrollmentId: "cm2", state: "PRESENT" }] });
    expect(r.success).toBe(false);
  });
  it("limits pageSize to 50 to bound database queries", () => {
    expect(listSchema.safeParse({ pageSize: "1000" }).success).toBe(false);
  });
});

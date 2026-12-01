
import { beforeEach, describe, expect, it, vi } from "vitest";

const sessionState = vi.hoisted(() => ({ current: null as null | { user: { id: string; role: string; name: string; email: string } } }));
const mockDb = vi.hoisted(() => ({
  enrollment: { findFirst: vi.fn() },
  course: { findUnique: vi.fn() },
}));

vi.mock("@/auth", () => ({ auth: vi.fn(async () => sessionState.current) }));
vi.mock("@/lib/db", () => ({ db: mockDb }));

import { canViewStudent, requireCourseTeacher, requireRole } from "@/server/authz";

const asUser = (id: string, role: string) => (sessionState.current = { user: { id, role, name: id, email: `${id}@uce.edu.ec` } });

beforeEach(() => {
  sessionState.current = null;
  vi.clearAllMocks();
});

describe("Authorization", () => {
  it("returns 401 without a session", async () => {
    await expect(requireRole("ADMIN")).rejects.toMatchObject({ status: 401 });
  });
  it("rejects a student from administrator operations with 403", async () => {
    asUser("est1", "STUDENT");
    await expect(requireRole("ADMIN")).rejects.toMatchObject({ status: 403 });
  });
  it("allows a student to view only their own data", async () => {
    const u = { id: "est1", role: "STUDENT" as const, name: "", email: "" };
    expect(await canViewStudent(u, "est1")).toBe(true);
    expect(await canViewStudent(u, "est2")).toBe(false);
  });
  it("allows a teacher to view students enrolled in their courses", async () => {
    const d = { id: "doc1", role: "TEACHER" as const, name: "", email: "" };
    mockDb.enrollment.findFirst.mockResolvedValueOnce(null);
    expect(await canViewStudent(d, "est9")).toBe(false);
    mockDb.enrollment.findFirst.mockResolvedValueOnce({ id: "m1" });
    expect(await canViewStudent(d, "est1")).toBe(true);
  });
  it("denies access to another teacher’s course with 403", async () => {
    asUser("doc1", "TEACHER");
    mockDb.course.findUnique.mockResolvedValueOnce({ teacherId: "doc2" });
    await expect(requireCourseTeacher("mat1")).rejects.toMatchObject({ status: 403 });
  });
  it("returns 403 for an unknown course without disclosing identifiers", async () => {
    asUser("doc1", "TEACHER");
    mockDb.course.findUnique.mockResolvedValueOnce(null);
    await expect(requireCourseTeacher("not-found")).rejects.toMatchObject({ status: 403 });
  });
});

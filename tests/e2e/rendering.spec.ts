import { randomUUID } from "node:crypto";
import { expect, test } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { signInViaUI, TEST_USERS } from "./helpers";

test("SSG: degree programs retain the build timestamp after reloading", async ({ page }) => {
  await page.goto("/degree-programs");
  const label = page.getByText(/SSG.*generated/);
  const firstRender = await label.innerText();
  await page.waitForTimeout(1100); 
  await page.reload();
  await expect(label).toHaveText(firstRender);
  await expect(page.getByRole("link", { name: /Information Systems/ })).toBeVisible();
});

test("SSR: student grades render again for each request", async ({ page }) => {
  await signInViaUI(page, TEST_USERS.student);
  await page.goto("/student/grades");
  const label = page.getByText(/SSR.*generated/);
  const firstRender = await label.innerText();
  await page.waitForTimeout(1100);
  await page.reload();
  await expect(label).not.toHaveText(firstRender);
});

test("ISR: publishing an announcement updates the public page without rebuilding", async ({ page }) => {
  await page.goto("/announcements");
  const title = `Verification notice ${randomUUID()}`;
  await expect(page.getByRole("heading", { name: title })).toHaveCount(0);
  await signInViaUI(page, TEST_USERS.admin);
  const response = await page.request.post("/api/announcements", { data: { title, content: "Incremental regeneration verification in the local test environment." } });
  expect(response.status()).toBe(201);
  await expect.poll(async () => (await page.request.get("/announcements")).text()).toContain(title);
  await page.goto("/announcements");
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
});

test("CSR: create, deactivate and delete a user through the panel", async ({ page }) => {
  await signInViaUI(page, TEST_USERS.admin);
  await page.goto("/admin");
  const email = `test-${randomUUID()}@uce.edu.ec`;
  await page.getByRole("button", { name: "New user" }).click();
  const form = page.getByRole("dialog", { name: "New user" });
  await form.getByRole("textbox", { name: "Name", exact: true }).fill("Verification student");
  await form.getByRole("textbox", { name: "Email", exact: true }).fill(email);
  await form.getByLabel("Password").fill("Uce2026*Test");
  await form.getByRole("button", { name: "Create", exact: true }).click();
  await expect(form).not.toBeVisible();
  await page.getByLabel("Search by name or email").fill(email);
  const row = page.getByRole("row").filter({ hasText: email });
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "Deactivate", exact: true }).click();
  await expect(row.getByText("Inactive", { exact: true })).toBeVisible();
  await row.getByRole("button", { name: /Delete / }).click();
  const confirmation = page.getByRole("dialog", { name: "Confirm deletion" });
  await expect(confirmation).toBeVisible();
  await confirmation.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(confirmation).not.toBeVisible();
  await expect(page.getByText("No records found.", { exact: true })).toBeVisible();
});

test("CSR: filters, pagination and period changes query the correct data", async ({ page }) => {
  await signInViaUI(page, TEST_USERS.admin);
  await page.goto("/admin");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("navigation", { name: "Pagination" })).toContainText("Page 2");
  await page.getByRole("combobox", { name: "Role", exact: true }).selectOption("TEACHER");
  await expect(page.getByRole("navigation", { name: "Pagination" })).toContainText("3 entries");
  await page.getByRole("tab", { name: "Enrollments", exact: true }).click();
  await expect(page.getByRole("table", { name: "Enrollments" })).toBeVisible();
  const queryResponse = page.waitForResponse(r => r.url().includes("/api/enrollments?") && r.url().includes("period=2026-1") && r.status() === 200);
  await page.getByRole("combobox", { name: "Period", exact: true }).selectOption("2026-1");
  await queryResponse;
  await expect(page.getByText("No records found.", { exact: true })).toBeVisible();
  await page.getByRole("combobox", { name: "Period", exact: true }).selectOption("2026-2");
  await expect(page.getByRole("table", { name: "Enrollments" })).toBeVisible();
});

test("Accessibility: arrow keys move focus between administrator tabs", async ({ page }) => {
  await signInViaUI(page, TEST_USERS.admin);
  await page.goto("/admin");
  await page.getByRole("tab", { name: "Users", exact: true }).focus();
  await page.keyboard.press("ArrowRight");
  const courses = page.getByRole("tab", { name: "Courses", exact: true });
  await expect(courses).toBeFocused();
  await expect(courses).toHaveAttribute("aria-selected", "true");
});

test("Real time: notification bell receives and marks a grade notice as read", async ({ page, browser }) => {
  await signInViaUI(page, TEST_USERS.student);
  await page.getByRole("button", { name: /Notifications:/ }).click();
  await expect(page.getByText("Real time: connected", { exact: true })).toBeVisible();
  const teacher = await browser.newPage();
  try {
    await signInViaUI(teacher, TEST_USERS.teacher);
    const session = await (await page.request.get("/api/auth/session")).json();
    const courses = await (await teacher.request.get("/api/courses?q=PW-701")).json();
    const enrollments = await (await teacher.request.get(`/api/enrollments?courseId=${courses.data[0].id}`)).json();
    const enrollment = enrollments.data.find((m: { student: { id: string } }) => m.student.id === session.user.id);
    expect(enrollment).toBeTruthy();
    const response = await teacher.request.post("/api/grades", { data: { enrollmentId: enrollment.id, type: "MIDTERM1", value: 8.65 } });
    expect(response.status()).toBe(201);
    await expect(page.getByRole("status").filter({ hasText: "Grade published:" })).toBeVisible();
    await page.getByRole("button", { name: "Mark as read", exact: true }).click();
    await expect(page.getByRole("button", { name: "Notifications: 0 unread", exact: true })).toBeVisible();
  } finally {
    await teacher.close();
  }
});

test("Mobile: the panel uses cards and preserves dark mode", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await signInViaUI(page, TEST_USERS.admin);
  await page.goto("/admin");
  await expect(page.getByRole("list", { name: "Users", exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "Users", exact: true })).not.toBeVisible();
  await page.getByRole("button", { name: "Switch to dark mode", exact: true }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.screenshot({ path: "test-results/evidence/admin-mobile-dark.png", fullPage: true, animations: "disabled" });
  await page.setViewportSize({ width: 1366, height: 900 });
  await expect(page.getByRole("table", { name: "Users", exact: true })).toBeVisible();
  await page.screenshot({ path: "test-results/evidence/admin-desktop.png", fullPage: true, animations: "disabled" });
});

test("Notifications: mark all own notices read even when there are more than 20", async ({ page }) => {
  const db = new PrismaClient();
  const ids = Array.from({ length: 22 }, () => randomUUID());
  try {
    const student = await db.user.findUniqueOrThrow({ where: { email: TEST_USERS.student } });
    const teacher = await db.user.findUniqueOrThrow({ where: { email: TEST_USERS.teacher } });
    await db.notification.createMany({ data: ids.map((id, i) => ({ id, userId: i === 21 ? teacher.id : student.id, title: "Regression notice", message: "Pending notification regression test", read: false })) });
    await signInViaUI(page, TEST_USERS.student);
    await page.getByRole("button", { name: /Notifications:/ }).click();
    await page.getByRole("button", { name: "Mark as read", exact: true }).click();
    await expect(page.getByRole("button", { name: "Notifications: 0 unread", exact: true })).toBeVisible();
    expect((await db.notification.findUniqueOrThrow({ where: { id: ids[21] } })).read).toBe(false);
  } finally {
    await db.notification.deleteMany({ where: { id: { in: ids } } });
    await db.$disconnect();
  }
});

test("Period: switching from page 2 resets the new period to page 1", async ({ page }) => {
  const db = new PrismaClient();
  const id = randomUUID();
  try {
    const student = await db.user.findUniqueOrThrow({ where: { email: TEST_USERS.student } });
    const course = await db.course.findUniqueOrThrow({ where: { code: "PW-701" } });
    await db.enrollment.create({ data: { id, studentId: student.id, courseId: course.id, period: "2025-2" } });
    await signInViaUI(page, TEST_USERS.admin);
    await page.goto("/admin");
    await page.getByRole("tab", { name: "Enrollments", exact: true }).click();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByRole("navigation", { name: "Pagination" })).toContainText("Page 2");
    await page.getByRole("combobox", { name: "Period", exact: true }).selectOption("2025-2");
    await expect(page.getByRole("table", { name: "Enrollments", exact: true })).toContainText("Juan Pérez");
    await expect(page.getByRole("navigation", { name: "Pagination" })).toContainText("Page 1 of 1");
  } finally {
    await db.enrollment.deleteMany({ where: { id } });
    await db.$disconnect();
  }
});

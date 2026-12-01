
import crypto from "node:crypto";
import { expect, test } from "@playwright/test";
import { TEST_USERS, signInViaUI, findIdBySearch } from "./helpers";

test("A01: /admin redirects unauthenticated users to sign in", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login/);
});

test("A01: students cannot access the administration API (403)", async ({ page }) => {
  await signInViaUI(page, TEST_USERS.student);
  const r = await page.request.get("/api/users");
  expect(r.status()).toBe(403);
});

test("A01: students cannot view another student’s grades (403)", async ({ page, browser }) => {

  const admin = await browser.newPage();
  await signInViaUI(admin, TEST_USERS.admin);
  const otherStudentId = await findIdBySearch(admin, "users", TEST_USERS.otherStudent);
  await admin.close();

  await signInViaUI(page, TEST_USERS.student);
  const r = await page.request.get(`/api/grades?studentId=${otherStudentId}`);
  expect(r.status()).toBe(403);
});

test("A01: teachers cannot record grades for another teacher’s course (403)", async ({ page, browser }) => {
  const admin = await browser.newPage();
  await signInViaUI(admin, TEST_USERS.admin);
  const courseId = await findIdBySearch(admin, "courses", "PW-701"); 
  const { data } = await (await admin.request.get(`/api/enrollments?courseId=${courseId}`)).json();
  await admin.close();

  await signInViaUI(page, TEST_USERS.otherTeacher); 
  const r = await page.request.post("/api/grades", { data: { enrollmentId: data[0].id, type: "FINAL", value: 10 } });
  expect(r.status()).toBe(403);
});

test("MON-01: the server rejects out-of-range grades (400)", async ({ page }) => {
  await signInViaUI(page, TEST_USERS.teacher);
  const r = await page.request.post("/api/grades", { data: { enrollmentId: "abc123", type: "MIDTERM1", value: 15 } });
  expect(r.status()).toBe(400);
  const body = await r.json();
  expect(body.fields.some((c: { field: string }) => c.field === "value")).toBe(true);
});

test("A05: SQL injection text in search does not return extra data", async ({ page }) => {
  await signInViaUI(page, TEST_USERS.admin);
  const r = await page.request.get(`/api/users?q=${encodeURIComponent("' OR 1=1 --")}`);
  expect(r.status()).toBe(200);
  expect((await r.json()).meta.total).toBe(0);
});

test("A10/MON-06: malformed JSON returns 400 without internal details", async ({ page }) => {
  await signInViaUI(page, TEST_USERS.admin);
  const r = await page.request.post("/api/courses", { headers: { "Content-Type": "application/json" }, data: "{malformed" });
  expect(r.status()).toBe(400);
  expect(await r.text()).not.toMatch(/stack|at .*\.ts|prisma/i);
});

test("Webhook: invalid signature returns 401 and valid signature returns 200", async ({ request }) => {
  const body = JSON.stringify({ id: `evt_${crypto.randomUUID()}`, type: "message.delivered", data: { notificationId: "not-found" } });
  const ts = String(Math.floor(Date.now() / 1000));
  const invalidResponse = await request.post("/api/webhooks/email", {
    headers: { "Content-Type": "application/json", "x-signature": "0".repeat(64), "x-timestamp": ts },
    data: body,
  });
  expect(invalidResponse.status()).toBe(401);

  const signature = crypto.createHmac("sha256", process.env.WEBHOOK_SECRET ?? "").update(`${ts}.${body}`).digest("hex");
  const validResponse = await request.post("/api/webhooks/email", {
    headers: { "Content-Type": "application/json", "x-signature": signature, "x-timestamp": ts },
    data: body,
  });
  expect(validResponse.status()).toBe(200);
});

test("A02/MON-07: server sends security headers", async ({ request }) => {
  const r = await request.get("/");
  const h = r.headers();
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["strict-transport-security"]).toContain("max-age");
  expect(h["x-powered-by"]).toBeUndefined();
});

test("A02: the session cookie is HttpOnly and SameSite=Lax", async ({ page, context }) => {
  await signInViaUI(page, TEST_USERS.student);
  const cookie = (await context.cookies()).find((c) => c.name.includes("session-token"));
  expect(cookie?.httpOnly).toBe(true);
  expect(cookie?.sameSite).toBe("Lax");
});

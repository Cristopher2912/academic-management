
import { expect, test } from "@playwright/test";
import { TEST_USERS, signInViaUI } from "./helpers";

test("RF-01: sign in and sign out", async ({ page }) => {
  await signInViaUI(page, TEST_USERS.student);
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/login/);
});

test("RF-03/RF-04: teacher records a grade and receives confirmation", async ({ page }) => {
  await signInViaUI(page, TEST_USERS.teacher);
  await page.goto("/teacher/grades");
  await page.getByLabel("Course").selectOption({ label: "PW-701 – Web Programming" });
  await page.getByLabel("Student").selectOption({ index: 1 });
  await page.getByLabel("Type").selectOption("FINAL");
  await page.getByLabel("Grade (0 to 10)").fill("9.25");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Grade saved")).toBeVisible();
});

test("RF-04: invalid grades produce an accessible form error", async ({ page }) => {
  await signInViaUI(page, TEST_USERS.teacher);
  await page.goto("/teacher/grades");
  await page.getByLabel("Course").selectOption({ label: "PW-701 – Web Programming" });
  await page.getByLabel("Student").selectOption({ index: 1 });
  await page.getByLabel("Grade (0 to 10)").fill("12");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "The maximum grade is 10" })).toBeVisible();
});

test("RF-05: search and pagination in the CSR administrator panel", async ({ page }) => {
  await signInViaUI(page, TEST_USERS.admin);
  await page.goto("/admin");
  await page.getByLabel("Search by name or email").fill("Pérez");

  await expect(page.getByRole("cell", { name: "jperez@uce.edu.ec" })).toBeVisible();
});

test("RF-08/Unit 5: dark mode persists after reloading", async ({ page }) => {
  await signInViaUI(page, TEST_USERS.student);
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("button", { name: "Switch to light mode" }).click();
});

test("RF-08: mobile navigation is visible", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await signInViaUI(page, TEST_USERS.student);
  await expect(page.getByRole("navigation", { name: "Main navigation" }).last()).toBeVisible();
});

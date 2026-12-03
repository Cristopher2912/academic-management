
import { expect, test } from "@playwright/test";
import { TEST_USERS } from "./helpers";

test("A07/MON-02: login is blocked after five incorrect passwords", async ({ page }) => {
  await page.goto("/login");
  for (let i = 0; i < 6; i++) {
    await page.getByLabel("Institutional email").fill(TEST_USERS.student);
    await page.getByLabel("Password").fill("IncorrectPassword1");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.locator("#login-error")).toBeVisible();
    await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeEnabled();
  }
  await expect(page.locator("#login-error")).toContainText("Too many attempts");
});

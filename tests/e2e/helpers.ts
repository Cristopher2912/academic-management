import { expect, type Page } from "@playwright/test";

export const PASSWORD = process.env.SEED_PASSWORD ?? "Uce2026*Demo";
export const TEST_USERS = {
  admin: "admin@uce.edu.ec",
  teacher: "mfernandez@uce.edu.ec", 
  otherTeacher: "cjaramillo@uce.edu.ec", 
  student: "jperez@uce.edu.ec",
  otherStudent: "aguerrero@uce.edu.ec",
};


export async function signInViaUI(page: Page, email: string, key = PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("Institutional email").fill(email);
  await page.getByLabel("Password").fill(key);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/dashboard/);
}


export async function findIdBySearch(page: Page, resource: string, q: string) {
  const r = await page.request.get(`/api/${resource}?q=${encodeURIComponent(q)}`);
  const { data } = await r.json();
  return data[0].id as string;
}

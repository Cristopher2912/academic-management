import { expect, test } from "@playwright/test";
import { PASSWORD, TEST_USERS } from "./helpers";

test("The credentials callback also blocks access after five failures", async ({ request }) => {
  const headers = { "x-forwarded-for": "203.0.113.207" };
  const { csrfToken } = await (await request.get("/api/auth/csrf", { headers })).json();
  for (let attempt = 0; attempt < 5; attempt++) {
    await request.post("/api/auth/callback/credentials", { headers, form: { csrfToken, email: TEST_USERS.student, password: "IncorrectPassword1" }, maxRedirects: 0 });
  }
  await request.post("/api/auth/callback/credentials", { headers, form: { csrfToken, email: TEST_USERS.student, password: PASSWORD }, maxRedirects: 0 });
  const session = await (await request.get("/api/auth/session", { headers })).json();
  expect(session?.user).toBeUndefined();
});

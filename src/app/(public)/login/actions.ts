"use server";
/**
 * Sign-in Server Action – Owner: Kevin Tenorio
 * 1. Validates input with Zod on the server (MON-01).
 * 2. Limits to 5 failed attempts per minute per IP (MON-02, OWASP A07: brute force).
 * 3. Calls Auth.js; on failure, records the failed attempt and returns a generic error message.
 */
import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { signIn, signOut } from "@/auth";
import { loginSchema } from "@/lib/validation/auth";
import { checkRateLimit, ipFromHeaders, rateLimit } from "@/server/rate-limit";

export type LoginState = { error?: string };

export async function signInAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: "Enter a valid email and a password of at least 8 characters." };

  const ip = ipFromHeaders(await headers());
  const key = `login:${ip}`;
  const status = checkRateLimit(key, 5);
  if (status.blocked) {
    return { error: `Too many attempts. Wait ${status.retryAfter} seconds and try again.` };
  }

  try {
    // If valid, Auth.js sets the session cookie and redirects (throws an internal redirect).
    await signIn("credentials", { ...parsed.data, redirectTo: "/dashboard" });
    return {};
  } catch (error) {
    if (error instanceof AuthError) {
      rateLimit(key, 5, 60_000);
      return { error: "Invalid email or password." };
    }
    throw error; // success redirect must propagate
  }
}

export async function signOutAction() {
  await signOut({ redirectTo: "/login" });
}
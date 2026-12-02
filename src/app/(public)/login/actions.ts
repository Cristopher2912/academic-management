"use server";
/**
 * Sign-in Server Action – Owner: Kevin Tenorio
 * 1. Validates input with Zod on the server (MON-01).
 * 2. Limits to 5 attempts per minute per IP (MON-02, OWASP A07: brute force).
 * 3. Calls Auth.js; on failure, returns a generic error message.
 */
import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { signIn, signOut } from "@/auth";
import { loginSchema } from "@/lib/validation/auth";
import { ipFromHeaders, rateLimit } from "@/server/rate-limit";

export type LoginState = { error?: string };

export async function signInAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return { error: "Enter a valid email and a password of at least 8 characters." };

  const ip = ipFromHeaders(await headers());
  const limit = rateLimit(`login:${ip}`, 5, 60_000);
  if (!limit.allowed) {
    return { error: `Too many attempts. Wait ${limit.retryAfter} seconds and try again.` };
  }

  try {
    // If valid, Auth.js sets the session cookie and redirects (throws an internal redirect).
    await signIn("credentials", { ...parsed.data, redirectTo: "/dashboard" });
    return {};
  } catch (error) {
    if (error instanceof AuthError) return { error: "Invalid email or password." };
    throw error; // success redirect must propagate
  }
}

export async function signOutAction() {
  await signOut({ redirectTo: "/login" });
}

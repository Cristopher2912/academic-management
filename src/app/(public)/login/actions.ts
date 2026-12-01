"use server";
/** Sign-in Server Action — Kevin Tenorio. Validate with Zod, limit failed attempts by IP, and return generic authentication errors. */
import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { signIn, signOut } from "@/auth";
import { loginSchema } from "@/lib/validation/auth";
import { checkRateLimit, ipFromHeaders } from "@/server/rate-limit";

export type LoginState = { error?: string };

const MAX_FAILURES = 5;

export async function signInAction(_previous: LoginState, formData: FormData): Promise<LoginState> {
  const data = loginSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!data.success) return { error: "Enter a valid email and a password with at least 8 characters." };

  const key = `login:${ipFromHeaders(await headers())}`;
  const state = checkRateLimit(key, MAX_FAILURES);
  if (state.blocked) {
    return { error: `Too many attempts. Wait ${state.retryAfter} seconds and try again.` };
  }

  try {
    // Auth.js creates the session cookie and redirects after successful sign-in.
    await signIn("credentials", { ...data.data, redirectTo: "/dashboard" });
    return {};
  } catch (error) {
    if (error instanceof AuthError) {
      // authorize() also records failures through the HTTP callback.
      return { error: "Incorrect email or password." };
    }
    throw error; // Allow the successful sign-in redirect to propagate.
  }
}

export async function signOutAction() {
  await signOut({ redirectTo: "/login" });
}

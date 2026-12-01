import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  // If already signed in, there is no reason to show the login screen.
  if (await auth()) redirect("/dashboard");
  const { callbackUrl } = await searchParams;

  return (
    <main id="content" className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-4 py-10">
      <Link href="/" className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg px-3 text-sm font-medium text-brand-700 hover:bg-brand-50 dark:text-brand-100 dark:hover:bg-slate-800">
        <span aria-hidden>←</span> Back to home
      </Link>
      <div>
        <h1 className="text-2xl font-bold text-brand-900 dark:text-white">Sign in</h1>
        <p className="mt-1 text-sm text-muted dark:text-slate-400">Academic Management – Central University of Ecuador</p>
      </div>
      {callbackUrl && (
        <p className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-900 dark:bg-slate-800 dark:text-slate-200">
          Sign in to continue.
        </p>
      )}
      <LoginForm />
    </main>
  );
}

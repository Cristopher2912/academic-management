import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LoginForm } from "./LoginForm";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  // Si ya hay sesión, no tiene sentido mostrar el login.
  if (await auth()) redirect("/dashboard");
  const { callbackUrl } = await searchParams;

  return (
    <main id="contenido" className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-4 py-10">
      <Link href="/" className="inline-flex min-h-11 w-fit items-center gap-2 rounded-lg px-3 text-sm font-medium text-brand-700 hover:bg-brand-50 dark:text-brand-100 dark:hover:bg-slate-800">
        <span aria-hidden>←</span> Volver al inicio
      </Link>
      <div>
        <h1 className="text-2xl font-bold text-brand-900 dark:text-white">Iniciar sesión</h1>
        <p className="mt-1 text-sm text-muted dark:text-slate-400">Gestión Académica – Universidad Central del Ecuador</p>
      </div>
      {callbackUrl && (
        <p className="rounded-lg bg-brand-50 px-3 py-2 text-sm text-brand-900 dark:bg-slate-800 dark:text-slate-200">
          Inicia sesión para continuar.
        </p>
      )}
      <LoginForm />
    </main>
  );
}

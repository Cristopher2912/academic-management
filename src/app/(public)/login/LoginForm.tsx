"use client";
// Formulario de inicio de sesión accesible: etiquetas, autocompletado y error anunciado (role="alert").
import { useActionState } from "react";
import { iniciarSesion, type EstadoLogin } from "./actions";

const estadoInicial: EstadoLogin = {};

export function LoginForm() {
  const [estado, accion, enviando] = useActionState(iniciarSesion, estadoInicial);

  return (
    <form action={accion} className="flex flex-col gap-4" noValidate>
      <div className="flex flex-col gap-1">
        <label htmlFor="email" className="text-sm font-medium">Correo institucional</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          aria-invalid={estado.error ? true : undefined}
          aria-describedby={estado.error ? "login-error" : undefined}
          className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-text dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor="password" className="text-sm font-medium">Contraseña</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          minLength={8}
          aria-invalid={estado.error ? true : undefined}
          aria-describedby={estado.error ? "login-error" : undefined}
          className="min-h-11 rounded-lg border border-slate-300 bg-white px-3 text-text dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
        />
      </div>

      {estado.error && (
        <p id="login-error" role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-danger dark:bg-red-950 dark:text-red-200">
          {estado.error}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="min-h-11 rounded-lg bg-brand-700 font-semibold text-white transition hover:bg-brand-900 disabled:opacity-60"
      >
        {enviando ? "Ingresando..." : "Ingresar"}
      </button>
    </form>
  );
}

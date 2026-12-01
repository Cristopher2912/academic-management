/**
 * Página de inicio pública – Cristopher Alquinga
 * Server Component estático (se genera en el build). Solo el botón de tema es interactivo.
 */
import type { Metadata } from "next";
import Link from "next/link";
import { BotonTema } from "@/components/ui/Tema";

export const metadata: Metadata = { title: "Gestión Académica UCE" };

const funciones = [
  { icono: "★", titulo: "Notas al instante", texto: "Consulta tus parciales y tu promedio por materia en cuanto el docente los publica." },
  { icono: "✓", titulo: "Asistencia en un toque", texto: "Los docentes toman lista desde el celular y cada estudiante ve su porcentaje." },
  { icono: "🔔", titulo: "Avisos en tiempo real", texto: "Recibe una notificación en el momento en que se registra una nota nueva." },
  { icono: "✦", titulo: "Asistente de rendimiento", texto: "Fortalezas, alertas y recomendaciones concretas a partir de tus resultados." },
];

const roles = [
  { rol: "Estudiantes", puntos: ["Notas y promedio por materia", "Porcentaje de asistencia", "Notificaciones y anuncios"] },
  { rol: "Docentes", puntos: ["Registro de notas con validación", "Toma de asistencia por fecha", "Reportes de sus materias"] },
  { rol: "Administradores", puntos: ["Usuarios, materias y matrículas", "Publicación de anuncios", "Indicadores generales"] },
];

const vistaPrevia = [
  { materia: "Programación Web", nota: 9.5 },
  { materia: "Bases de Datos Avanzadas", nota: 8.2 },
  { materia: "Seguridad Informática", nota: 7.4 },
];

function Logo() {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className="grid size-9 place-items-center rounded-control bg-brand-700 text-sm font-black text-white dark:bg-brand-500">
        GA
      </span>
      <span className="text-sm font-bold leading-tight text-brand-900 sm:text-base dark:text-white">
        Gestión Académica <span className="text-brand-500 dark:text-brand-300">UCE</span>
      </span>
    </span>
  );
}

export default function InicioPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      {/* Barra superior */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-surface/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" aria-label="Gestión Académica UCE, inicio">
            <Logo />
          </Link>
          <nav aria-label="Principal" className="flex items-center gap-1">
            <Link href="/carreras" className="hidden min-h-touch items-center rounded-control px-3 text-sm font-medium hover:bg-brand-50 sm:flex dark:hover:bg-slate-800">
              Carreras
            </Link>
            <Link href="/anuncios" className="hidden min-h-touch items-center rounded-control px-3 text-sm font-medium hover:bg-brand-50 sm:flex dark:hover:bg-slate-800">
              Anuncios
            </Link>
            <BotonTema />
            <Link href="/login" className="flex min-h-touch items-center whitespace-nowrap rounded-control bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-900 dark:bg-brand-500">
              Iniciar sesión
            </Link>
          </nav>
        </div>
      </header>

      <main id="contenido" className="flex-1">
        {/* Portada */}
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,var(--color-brand-100),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_top_right,rgba(43,108,163,0.25),transparent_60%)]" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 md:grid-cols-2 md:py-24">
            <div className="flex flex-col gap-6">
              <span className="w-fit rounded-full border border-brand-300 bg-surface px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand-700 dark:border-brand-700 dark:bg-slate-900 dark:text-brand-100">
                Universidad Central del Ecuador
              </span>
              <h1 className="text-4xl font-extrabold leading-tight text-brand-900 md:text-6xl dark:text-white">
                Tu vida académica, <span className="text-brand-500 dark:text-brand-300">en un solo lugar.</span>
              </h1>
              <p className="max-w-xl text-lg text-muted dark:text-slate-300">
                Notas, asistencia y avisos para estudiantes, docentes y administradores. Desde el celular o la computadora,
                con tus datos protegidos.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link href="/login" className="flex min-h-12 items-center justify-center rounded-control bg-brand-700 px-6 font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-brand-900 dark:bg-brand-500">
                  Ingresar a la plataforma
                </Link>
                <Link href="/carreras" className="flex min-h-12 items-center justify-center rounded-control border border-border bg-surface px-6 font-semibold text-brand-700 transition hover:border-brand-500 dark:border-slate-700 dark:bg-slate-900 dark:text-brand-100">
                  Ver oferta académica
                </Link>
              </div>
              <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted dark:text-slate-400">
                <li>✓ Accesible (WCAG 2.2)</li>
                <li>✓ Modo oscuro</li>
                <li>✓ Funciona en el celular</li>
              </ul>
            </div>

            {/* Vista previa ilustrativa de la app */}
            <div aria-hidden className="relative mx-auto w-full max-w-md">
              <div className="rounded-2xl border border-border bg-surface p-5 pb-16 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted dark:text-slate-400">Periodo 2026-2</p>
                    <p className="font-semibold">Mis notas</p>
                  </div>
                  <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-success dark:bg-green-950 dark:text-green-300">
                    Promedio 8.37
                  </span>
                </div>
                <ul className="flex flex-col gap-4">
                  {vistaPrevia.map((m) => (
                    <li key={m.materia} className="flex flex-col gap-1.5">
                      <div className="flex justify-between text-sm">
                        <span>{m.materia}</span>
                        <span className="font-semibold">{m.nota.toFixed(2)}</span>
                      </div>
                      <div className="h-2 rounded-full bg-brand-50 dark:bg-slate-800">
                        <div className="h-2 rounded-full bg-brand-700 dark:bg-brand-300" style={{ width: `${m.nota * 10}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="absolute -bottom-7 -left-3 flex items-center gap-3 rounded-card bg-brand-900 px-4 py-3 text-sm text-white shadow-lg md:-left-10">
                <span className="text-lg">🔔</span>
                <span>
                  <strong className="block">Nota publicada</strong>
                  Programación Web · Parcial 2: 9.50
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Funciones */}
        <section aria-labelledby="titulo-funciones" className="mx-auto max-w-6xl px-4 py-16">
          <h2 id="titulo-funciones" className="text-center text-3xl font-bold">Todo lo que necesitas en el semestre</h2>
          <p className="mx-auto mt-2 max-w-2xl text-center text-muted dark:text-slate-400">
            Menos correos y hojas de cálculo; más tiempo para aprender y enseñar.
          </p>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {funciones.map((f) => (
              <li key={f.titulo} className="rounded-card border border-border bg-surface p-6 transition hover:-translate-y-1 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
                <span aria-hidden className="grid size-11 place-items-center rounded-full bg-brand-50 text-xl text-brand-700 dark:bg-slate-800 dark:text-brand-100">
                  {f.icono}
                </span>
                <h3 className="mt-4 font-semibold">{f.titulo}</h3>
                <p className="mt-1 text-sm text-muted dark:text-slate-400">{f.texto}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Roles */}
        <section aria-labelledby="titulo-roles" className="bg-surface py-16 dark:bg-slate-900">
          <div className="mx-auto max-w-6xl px-4">
            <h2 id="titulo-roles" className="text-center text-3xl font-bold">Una plataforma, tres perfiles</h2>
            <ul className="mt-10 grid gap-5 md:grid-cols-3">
              {roles.map((r) => (
                <li key={r.rol} className="rounded-card border border-border bg-surface-subtle p-6 dark:border-slate-800 dark:bg-slate-950">
                  <h3 className="text-lg font-semibold text-brand-700 dark:text-brand-100">{r.rol}</h3>
                  <ul className="mt-3 flex flex-col gap-2 text-sm">
                    {r.puntos.map((p) => (
                      <li key={p} className="flex gap-2">
                        <span aria-hidden className="text-success">✓</span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Llamado final */}
        <section className="mx-auto max-w-6xl px-4 py-16">
          <div className="flex flex-col items-center gap-4 rounded-2xl bg-brand-700 px-6 py-12 text-center text-white dark:bg-brand-900">
            <h2 className="text-2xl font-bold md:text-3xl">¿Listo para revisar tu semestre?</h2>
            <p className="max-w-xl text-brand-100">Ingresa con tu correo institucional y encuentra todo en un solo lugar.</p>
            <Link href="/login" className="flex min-h-12 items-center rounded-control bg-white px-6 font-semibold text-brand-900 transition hover:bg-brand-50">
              Iniciar sesión
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8 text-sm text-muted dark:border-slate-800 dark:text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 md:flex-row md:justify-between">
          <p>Universidad Central del Ecuador · Ingeniería en Sistemas de Información</p>
          <p>Proyecto de Programación Web · 2026</p>
        </div>
      </footer>
    </div>
  );
}

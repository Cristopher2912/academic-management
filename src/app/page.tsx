import Link from "next/link";

// Página de inicio pública. Es un Server Component: se genera en el servidor sin JavaScript extra.
const enlaces = [
  { href: "/carreras", titulo: "Carreras", detalle: "Oferta académica (SSG)" },
  { href: "/anuncios", titulo: "Anuncios", detalle: "Noticias institucionales (ISR)" },
  { href: "/login", titulo: "Iniciar sesión", detalle: "Estudiantes, docentes y administradores" },
];

export default function InicioPage() {
  return (
    <main id="contenido" className="mx-auto flex max-w-4xl flex-col gap-8 px-4 py-12 md:py-20">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-semibold uppercase tracking-wide text-brand-500">Universidad Central del Ecuador</p>
        <h1 className="text-3xl font-bold text-brand-900 md:text-5xl dark:text-white">Gestión Académica</h1>
        <p className="max-w-2xl text-muted dark:text-slate-300">
          Consulta de notas, registro de asistencia y notificaciones en tiempo real para toda la comunidad universitaria.
        </p>
      </header>

      <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {enlaces.map((e) => (
          <li key={e.href}>
            <Link
              href={e.href}
              className="block h-full rounded-card border border-brand-100 bg-surface p-5 shadow-sm transition hover:border-brand-500 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
            >
              <span className="block text-lg font-semibold text-brand-700 dark:text-brand-100">{e.titulo}</span>
              <span className="mt-1 block text-sm text-muted dark:text-slate-400">{e.detalle}</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}

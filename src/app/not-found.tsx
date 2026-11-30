import Link from "next/link";

// RF-10: página 404 controlada.
export default function NotFound() {
  return (
    <main id="contenido" className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-24 text-center">
      <h1 className="text-2xl font-bold">Página no encontrada</h1>
      <p className="text-muted dark:text-slate-400">La dirección que buscas no existe o fue movida.</p>
      <Link href="/" className="rounded-lg bg-brand-700 px-4 py-2 font-medium text-white hover:bg-brand-900">
        Volver al inicio
      </Link>
    </main>
  );
}

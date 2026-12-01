"use client";
/**
 * Navegación mobile-first – Milisen Narváez
 * Móvil: barra inferior fija (al alcance del pulgar). Escritorio: barra lateral.
 * La página actual se marca con aria-current="page" (no solo con color).
 */
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Rol } from "@prisma/client";
import { cn } from "@/lib/cn";

type Enlace = { href: string; texto: string; icono: string };

const enlacesPorRol: Record<Rol, Enlace[]> = {
  ADMIN: [
    { href: "/dashboard", texto: "Inicio", icono: "⌂" },
    { href: "/admin", texto: "Administración", icono: "⚙" },
    { href: "/demo/mui", texto: "Reportes", icono: "▤" },
    { href: "/demo/ia", texto: "Asistente IA", icono: "✦" },
  ],
  DOCENTE: [
    { href: "/dashboard", texto: "Inicio", icono: "⌂" },
    { href: "/docente/notas", texto: "Notas", icono: "✎" },
    { href: "/docente/asistencia", texto: "Asistencia", icono: "✓" },
    { href: "/demo/ia", texto: "Asistente IA", icono: "✦" },
  ],
  ESTUDIANTE: [
    { href: "/dashboard", texto: "Inicio", icono: "⌂" },
    { href: "/estudiante/notas", texto: "Mis notas", icono: "★" },
    { href: "/anuncios", texto: "Anuncios", icono: "✉" },
    { href: "/demo/ia", texto: "Asistente IA", icono: "✦" },
  ],
};

export function Navegacion({ rol }: { rol: Rol }) {
  const ruta = usePathname();
  const enlaces = enlacesPorRol[rol];
  const activo = (href: string) => ruta === href || ruta.startsWith(`${href}/`);

  return (
    <>
      {/* Escritorio */}
      <nav aria-label="Navegación principal" className="hidden w-56 shrink-0 flex-col gap-1 border-r border-border bg-surface p-3 md:flex dark:border-slate-800 dark:bg-slate-900">
        {enlaces.map((e) => (
          <Link
            key={e.href}
            href={e.href}
            aria-current={activo(e.href) ? "page" : undefined}
            className={cn(
              "flex min-h-touch items-center gap-3 rounded-control px-3 text-sm font-medium",
              activo(e.href) ? "bg-brand-700 text-white" : "text-text hover:bg-brand-50 dark:text-slate-200 dark:hover:bg-slate-800",
            )}
          >
            <span aria-hidden>{e.icono}</span>
            {e.texto}
          </Link>
        ))}
      </nav>

      {/* Móvil */}
      <nav aria-label="Navegación principal" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-surface md:hidden dark:border-slate-800 dark:bg-slate-900">
        {enlaces.map((e) => (
          <Link
            key={e.href}
            href={e.href}
            aria-current={activo(e.href) ? "page" : undefined}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium",
              activo(e.href) ? "text-brand-700 dark:text-brand-100" : "text-muted dark:text-slate-400",
            )}
          >
            <span aria-hidden className="text-lg">{e.icono}</span>
            {e.texto}
          </Link>
        ))}
      </nav>
    </>
  );
}

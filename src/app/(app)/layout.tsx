/**
 * Layout del área privada – Cristopher Alquinga
 * Server Component: lee la sesión en el servidor. El proxy ya protege estas rutas;
 * esta verificación es una segunda barrera (defensa en profundidad).
 */
import { redirect } from "next/navigation";
import { obtenerUsuario } from "@/server/authz";
import { Navegacion } from "@/components/ui/Navegacion";
import { BotonTema } from "@/components/ui/Tema";
import { BotonCerrarSesion } from "@/components/BotonCerrarSesion";
import { CampanaNotificaciones } from "@/components/app/CampanaNotificaciones";
import { SelectorPeriodo } from "@/components/app/SelectorPeriodo";

const nombreRol = { ADMIN: "Administrador", DOCENTE: "Docente", ESTUDIANTE: "Estudiante" } as const;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const usuario = await obtenerUsuario();
  if (!usuario) redirect("/login");

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-border bg-surface/95 px-4 py-2 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="min-w-0">
          <p className="truncate font-semibold text-brand-900 dark:text-white">{usuario.nombre}</p>
          <p className="text-xs text-muted dark:text-slate-400">{nombreRol[usuario.rol]}</p>
        </div>
        <div className="flex items-center gap-1">
          <SelectorPeriodo />
          <CampanaNotificaciones />
          <BotonTema />
          <BotonCerrarSesion />
        </div>
      </header>
      <div className="flex flex-1">
        <Navegacion rol={usuario.rol} />
        {/* pb-20: espacio para la barra de navegación inferior en móvil */}
        <div className="min-w-0 flex-1 pb-20 md:pb-0">{children}</div>
      </div>
    </div>
  );
}

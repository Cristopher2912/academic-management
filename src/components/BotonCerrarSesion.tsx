// Botón de cierre de sesión (RF-01). Es un formulario con Server Action: funciona incluso sin JavaScript.
import { cerrarSesion } from "@/app/(public)/login/actions";

export function BotonCerrarSesion() {
  return (
    <form action={cerrarSesion}>
      <button
        type="submit"
        className="min-h-10 rounded-lg px-3 text-sm font-medium text-brand-700 hover:bg-brand-50 dark:text-brand-100 dark:hover:bg-slate-800"
      >
        Cerrar sesión
      </button>
    </form>
  );
}

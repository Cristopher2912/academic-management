"use client";
// Modo oscuro persistente: el store de Zustand guarda la preferencia y aquí se aplica a <html>.
import { useEffect } from "react";
import { useUI } from "@/stores/ui-store";

/** Sincroniza la clase .dark del <html> con el tema guardado. */
export function SincronizarTema() {
  const tema = useUI((s) => s.tema); // selector: solo se re-renderiza si cambia el tema
  useEffect(() => {
    document.documentElement.classList.toggle("dark", tema === "oscuro");
  }, [tema]);
  return null;
}

/** Script que aplica el tema ANTES de pintar la página (evita el destello claro al recargar). */
export const scriptTemaInicial = `try{var e=JSON.parse(localStorage.getItem("ui-preferencias")||"{}");if(e.state&&e.state.tema==="oscuro")document.documentElement.classList.add("dark")}catch(_){}`;

export function BotonTema() {
  const tema = useUI((s) => s.tema);
  const cambiarTema = useUI((s) => s.cambiarTema);
  const oscuro = tema === "oscuro";
  return (
    <button
      type="button"
      onClick={cambiarTema}
      aria-pressed={oscuro}
      aria-label={oscuro ? "Activar modo claro" : "Activar modo oscuro"}
      className="min-h-touch min-w-touch rounded-control text-lg hover:bg-brand-50 dark:hover:bg-slate-800"
    >
      <span aria-hidden>{oscuro ? "☀" : "☾"}</span>
    </button>
  );
}

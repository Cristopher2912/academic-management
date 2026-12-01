"use client";
/**
 * Panel de administración – CSR (Client-Side Rendering) – Cristopher Alquinga
 * Todo este panel se construye en el NAVEGADOR: el servidor envía un HTML mínimo y el JavaScript
 * pide los datos a la API REST con TanStack Query (se ven en la pestaña Network de F12).
 * Es adecuado porque es muy interactivo, está detrás de un login y el SEO no importa.
 */
import { useState } from "react";
import { cn } from "@/lib/cn";
import { TabUsuarios } from "./TabUsuarios";
import { TabMaterias } from "./TabMaterias";
import { TabMatriculas } from "./TabMatriculas";
import { TabAnuncios } from "./TabAnuncios";

const pestañas = [
  { id: "usuarios", texto: "Usuarios", Componente: TabUsuarios },
  { id: "materias", texto: "Materias", Componente: TabMaterias },
  { id: "matriculas", texto: "Matrículas", Componente: TabMatriculas },
  { id: "anuncios", texto: "Anuncios", Componente: TabAnuncios },
] as const;

export function PanelAdmin() {
  const [activa, setActiva] = useState<(typeof pestañas)[number]["id"]>("usuarios");
  const Actual = pestañas.find((p) => p.id === activa)!.Componente;

  // Pestañas accesibles: role="tablist" y flechas izquierda/derecha para moverse con el teclado.
  const alTeclado = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const i = pestañas.findIndex((p) => p.id === activa);
    const siguiente = pestañas[(i + (e.key === "ArrowRight" ? 1 : -1) + pestañas.length) % pestañas.length].id;
    setActiva(siguiente);
    e.currentTarget.querySelector<HTMLButtonElement>(`#tab-${siguiente}`)?.focus();
  };

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Secciones de administración" onKeyDown={alTeclado} className="flex gap-1 overflow-x-auto border-b border-border dark:border-slate-800">
        {pestañas.map((p) => (
          <button
            key={p.id}
            role="tab"
            id={`tab-${p.id}`}
            aria-selected={activa === p.id}
            aria-controls={`panel-${p.id}`}
            tabIndex={activa === p.id ? 0 : -1}
            onClick={() => setActiva(p.id)}
            className={cn(
              "min-h-touch whitespace-nowrap border-b-2 px-4 text-sm font-semibold",
              activa === p.id ? "border-brand-700 text-brand-700 dark:border-brand-300 dark:text-brand-100" : "border-transparent text-muted",
            )}
          >
            {p.texto}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${activa}`} aria-labelledby={`tab-${activa}`}>
        <Actual />
      </div>
    </div>
  );
}

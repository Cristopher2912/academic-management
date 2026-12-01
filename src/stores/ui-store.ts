/**
 * Estado global de la interfaz con Zustand – Milisen Narváez (tema) y Cristopher Alquinga (periodo, sidebar)
 *
 * Solo guarda decisiones de la INTERFAZ (estado global del cliente). Los datos del servidor
 * (notas, materias...) NUNCA se guardan aquí: viven en la caché de TanStack Query.
 * El periodo se usa como parte del queryKey de las consultas.
 *
 * `persist` guarda tema y periodo en localStorage: el modo oscuro sobrevive a recargas.
 */
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Tema = "claro" | "oscuro";

type EstadoUI = {
  tema: Tema;
  periodo: string;
  sidebarAbierta: boolean;
  cambiarTema: () => void;
  setPeriodo: (periodo: string) => void;
  alternarSidebar: () => void;
};

export const useUI = create<EstadoUI>()(
  persist(
    (set) => ({
      tema: "claro",
      periodo: "2026-2",
      sidebarAbierta: true,
      cambiarTema: () => set((s) => ({ tema: s.tema === "claro" ? "oscuro" : "claro" })),
      setPeriodo: (periodo) => set({ periodo }),
      alternarSidebar: () => set((s) => ({ sidebarAbierta: !s.sidebarAbierta })),
    }),
    {
      name: "ui-preferencias", // clave en localStorage
      partialize: (s) => ({ tema: s.tema, periodo: s.periodo, sidebarAbierta: s.sidebarAbierta }),
    },
  ),
);

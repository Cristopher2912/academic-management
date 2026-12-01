/** Global UI state — Milisen Narváez (theme) and Cristopher Alquinga (period, sidebar). Persist interface preferences only; server data belongs in the TanStack Query cache. */
import { create } from "zustand";
import { persist } from "zustand/middleware";

export type Theme = "light" | "dark";

type UIState = {
  theme: Theme;
  period: string;
  sidebarOpen: boolean;
  toggleTheme: () => void;
  setPeriod: (period: string) => void;
  toggleSidebar: () => void;
};

export const useUI = create<UIState>()(
  persist(
    (set) => ({
      theme: "light",
      period: "2026-2",
      sidebarOpen: true,
      toggleTheme: () => set((s) => ({ theme: s.theme === "light" ? "dark" : "light" })),
      setPeriod: (period) => set({ period }),
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
    }),
    {
      name: "ui-preferences", // localStorage key
      partialize: (s) => ({ theme: s.theme, period: s.period, sidebarOpen: s.sidebarOpen }),
    },
  ),
);

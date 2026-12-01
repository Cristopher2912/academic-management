"use client";
// Persist the theme in Zustand and apply it to the HTML element.
import { useEffect } from "react";
import { useUI } from "@/stores/ui-store";

/* Synchronize the HTML dark class with the saved theme. */
export function SyncTheme() {
  const theme = useUI((s) => s.theme); // Only re-render when the theme changes.
  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);
  return null;
}

/* Apply the theme before the first paint to prevent a light flash on reload. */
export const initialThemeScript = `try{var e=JSON.parse(localStorage.getItem("ui-preferences")||"{}");if(e.state&&e.state.theme==="dark")document.documentElement.classList.add("dark")}catch(_){}`;

export function ThemeToggle() {
  const theme = useUI((s) => s.theme);
  const toggleTheme = useUI((s) => s.toggleTheme);
  const dark = theme === "dark";
  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-pressed={dark}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="min-h-touch min-w-touch rounded-control text-lg hover:bg-brand-50 dark:hover:bg-slate-800"
    >
      <span aria-hidden>{dark ? "☀" : "☾"}</span>
    </button>
  );
}

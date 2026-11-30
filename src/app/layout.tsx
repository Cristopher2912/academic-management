import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { Providers } from "./providers";
import { scriptTemaInicial } from "@/components/ui/Tema";

export const metadata: Metadata = {
  title: { default: "Gestión Académica UCE", template: "%s | Gestión Académica UCE" },
  description: "Plataforma académica para estudiantes, docentes y administradores.",
};

// Mobile-first: el viewport se adapta al ancho del dispositivo.
export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#114068" },
    { media: "(prefers-color-scheme: dark)", color: "#0a2740" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: la clase "dark" se aplica antes de hidratar según la preferencia guardada.
    <html lang="es" suppressHydrationWarning>
      <body className="min-h-dvh font-sans">
        {/* Script FIJO escrito por nosotros (no contiene datos del usuario): aplica el modo oscuro antes
            del primer pintado para evitar el destello. next/script con "beforeInteractive" es la forma
            que Next.js recomienda (un <script> directo genera una advertencia de React). */}
        <Script id="tema-inicial" strategy="beforeInteractive">
          {scriptTemaInicial}
        </Script>
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand-700 focus:px-4 focus:py-2 focus:text-white"
        >
          Saltar al contenido
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

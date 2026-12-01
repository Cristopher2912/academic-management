import type { Metadata, Viewport } from "next";
import Script from "next/script";
import "./globals.css";
import { Providers } from "./providers";
import { initialThemeScript } from "@/components/ui/Theme";

export const metadata: Metadata = {
  title: { default: "Academic Management UCE", template: "%s | Academic Management UCE" },
  description: "An academic platform for students, teachers, and administrators.",
};

// Mobile-first viewport fits the device width.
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
    // The saved dark class is applied before hydration.
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-dvh font-sans">
        {/* Apply a fixed, trusted theme script before the first paint to prevent a color flash. */}
        <Script id="initial-theme" strategy="beforeInteractive">
          {initialThemeScript}
        </Script>
        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-brand-700 focus:px-4 focus:py-2 focus:text-white"
        >
          Skip to content
        </a>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

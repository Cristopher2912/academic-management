import type { NextConfig } from "next";

/**
 * Configuración de Next.js + cabeceras de seguridad – Kevin Tenorio (MON-07, OWASP A02)
 *
 * CSP: solo se permite cargar recursos del propio sitio. 'unsafe-inline' en scripts y estilos
 * es necesario para los scripts de hidratación de Next.js y los estilos de Emotion (Chakra/MUI);
 * la alternativa más estricta es una CSP con nonce generada en proxy.ts (documentado en docs/seguridad.md).
 */
const esDesarrollo = process.env.NODE_ENV !== "production";
const wsUrl = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8080";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${esDesarrollo ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self' ${wsUrl}${esDesarrollo ? " ws://localhost:*" : ""}`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const cabecerasDeSeguridad = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false, // no anunciar la tecnología del servidor
  // Paquetes que solo se usan en el servidor (no se empaquetan para el navegador).
  serverExternalPackages: ["@prisma/client", "bcryptjs", "soap", "@grpc/grpc-js"],
  async headers() {
    return [{ source: "/(.*)", headers: cabecerasDeSeguridad }];
  },
};

export default nextConfig;

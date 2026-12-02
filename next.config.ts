import type { NextConfig } from "next";

/**
 * Next.js configuration + security headers – Kevin Tenorio (MON-07, OWASP A02)
 *
 * CSP: only allows loading resources from the site itself. 'unsafe-inline' in scripts and styles
 * is required for Next.js hydration scripts and Emotion styles (Chakra/MUI);
 * the stricter alternative is a nonce-based CSP generated in proxy.ts (documented in docs/security.md).
 */
const isDevelopment = process.env.NODE_ENV !== "production";
const wsUrl = process.env.NEXT_PUBLIC_WS_URL ?? "ws://localhost:8080";

const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  `connect-src 'self' ${wsUrl}${isDevelopment ? " ws://localhost:*" : ""}`,
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false, // do not advertise the server technology
  // Packages used only on the server (not bundled for the browser).
  serverExternalPackages: ["@prisma/client", "bcryptjs", "soap", "@grpc/grpc-js"],
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;

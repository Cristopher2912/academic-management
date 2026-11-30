import type { NextConfig } from "next";

// Configuración base de Next.js.
// Kevin agrega aquí las cabeceras de seguridad (CSP, HSTS, etc.) en su paquete.
const nextConfig: NextConfig = {
  reactStrictMode: true,
  // Paquetes que solo se usan en el servidor (no se empaquetan para el navegador).
  serverExternalPackages: ["@prisma/client", "bcryptjs", "soap", "@grpc/grpc-js"],
};

export default nextConfig;

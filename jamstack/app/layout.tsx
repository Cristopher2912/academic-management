export const metadata = { title: "Catálogo de materias – UCE (Jamstack)" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, background: "#f3f7fa", color: "#1e2b37" }}>{children}</body>
    </html>
  );
}

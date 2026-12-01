export const metadata = { title: "Course catalog – UCE (Jamstack)" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, background: "#f3f7fa", color: "#1e2b37" }}>{children}</body>
    </html>
  );
}

import Link from "next/link";

// RF-10: Custom 404 page.
export default function NotFound() {
  return (
    <main id="content" className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-24 text-center">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="text-muted dark:text-slate-400">The page you are looking for does not exist or has moved.</p>
      <Link href="/" className="rounded-lg bg-brand-700 px-4 py-2 font-medium text-white hover:bg-brand-900">
        Back to home
      </Link>
    </main>
  );
}

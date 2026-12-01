"use client";
// RF-10 / MON-06: Show a generic error to users.
// Keep technical error details off screen.
import { useEffect } from "react";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    // Use the digest to locate the error in server logs.
    console.error("Interface error", error.digest);
  }, [error]);

  return (
    <main id="content" className="mx-auto flex max-w-lg flex-col items-center gap-4 px-4 py-24 text-center">
      <h1 className="text-2xl font-bold">Something went wrong</h1>
      <p className="text-muted dark:text-slate-400" role="alert">
        We could not complete the operation. Try again in a few seconds.
      </p>
      <button onClick={reset} className="rounded-lg bg-brand-700 px-4 py-2 font-medium text-white hover:bg-brand-900">
        Try again
      </button>
    </main>
  );
}

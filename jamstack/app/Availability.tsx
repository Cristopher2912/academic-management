"use client";
// The JavaScript part of Jamstack fetches live API data in the browser.
import { useEffect, useState } from "react";

export function Availability({ api, total }: { api: string; total: number }) {
  const [current, setCurrent] = useState<number | null>(null);

  useEffect(() => {
    fetch(`${api}/api/public/courses`)
      .then((r) => r.json())
      .then((d: { data: unknown[] }) => setCurrent(d.data.length))
      .catch(() => setCurrent(null));
  }, [api]);

  return (
    <p style={{ background: "#dceaf3", borderRadius: 8, padding: "8px 12px", fontSize: 14 }}>
      Courses at build time: {total} · Live browser query: {current ?? "loading..."}
    </p>
  );
}

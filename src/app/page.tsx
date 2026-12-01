/** Public home page — Cristopher Alquinga. Static Server Component generated at build time; only the theme toggle is interactive. */
import type { Metadata } from "next";
import Link from "next/link";
import { ThemeToggle } from "@/components/ui/Theme";

export const metadata: Metadata = { title: "Academic Management UCE" };

const features = [
  { icon: "★", title: "Grades at a glance", text: "View your midterm grades and course averages as soon as your teacher publishes them." },
  { icon: "✓", title: "Attendance in one tap", text: "Teachers take attendance on their phones, and students can track their attendance rate." },
  { icon: "🔔", title: "Real-time updates", text: "Get notified as soon as a new grade is recorded." },
  { icon: "✦", title: "Performance assistant", text: "Strengths, alerts, and practical recommendations based on your results." },
];

const roles = [
  { role: "Students", points: ["Grades and averages by course", "Attendance rate", "Notifications and announcements"] },
  { role: "Teachers", points: ["Grade entry with validation", "Attendance by date", "Course reports"] },
  { role: "Administrators", points: ["Users, courses, and enrollments", "Publish announcements", "Overall indicators"] },
];

const preview = [
  { course: "Web Programming", grade: 9.5 },
  { course: "Advanced Databases", grade: 8.2 },
  { course: "Computer Security", grade: 7.4 },
];

function Logo() {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className="grid size-9 place-items-center rounded-control bg-brand-700 text-sm font-black text-white dark:bg-brand-500">
        AM
      </span>
      <span className="text-sm font-bold leading-tight text-brand-900 sm:text-base dark:text-white">
        Academic Management <span className="text-brand-500 dark:text-brand-300">UCE</span>
      </span>
    </span>
  );
}

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      {/* Top toolbar */}
      <header className="sticky top-0 z-30 border-b border-border/70 bg-surface/90 backdrop-blur dark:border-slate-800 dark:bg-slate-950/90">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/" aria-label="Academic Management UCE, home">
            <Logo />
          </Link>
          <nav aria-label="Main" className="flex items-center gap-1">
            <Link href="/degree-programs" className="hidden min-h-touch items-center rounded-control px-3 text-sm font-medium hover:bg-brand-50 sm:flex dark:hover:bg-slate-800">
              Degree programs
            </Link>
            <Link href="/announcements" className="hidden min-h-touch items-center rounded-control px-3 text-sm font-medium hover:bg-brand-50 sm:flex dark:hover:bg-slate-800">
              Announcements
            </Link>
            <ThemeToggle />
            <Link href="/login" className="flex min-h-touch items-center whitespace-nowrap rounded-control bg-brand-700 px-4 text-sm font-semibold text-white hover:bg-brand-900 dark:bg-brand-500">
              Sign in
            </Link>
          </nav>
        </div>
      </header>

      <main id="content" className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,var(--color-brand-100),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_top_right,rgba(43,108,163,0.25),transparent_60%)]" />
          <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 py-14 md:grid-cols-2 md:py-24">
            <div className="flex flex-col gap-6">
              <span className="w-fit rounded-full border border-brand-300 bg-surface px-3 py-1 text-xs font-semibold uppercase tracking-wide text-brand-700 dark:border-brand-700 dark:bg-slate-900 dark:text-brand-100">
                Central University of Ecuador
              </span>
              <h1 className="text-4xl font-extrabold leading-tight text-brand-900 md:text-6xl dark:text-white">
                Your academic life, <span className="text-brand-500 dark:text-brand-300">all in one place.</span>
              </h1>
              <p className="max-w-xl text-lg text-muted dark:text-slate-300">
                Grades, attendance, and updates for students, teachers, and administrators. On your phone or computer,
                with your data protected.
              </p>
              <div className="flex flex-col gap-3 sm:flex-row">
                <Link href="/login" className="flex min-h-12 items-center justify-center rounded-control bg-brand-700 px-6 font-semibold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-brand-900 dark:bg-brand-500">
                  Open the platform
                </Link>
                <Link href="/degree-programs" className="flex min-h-12 items-center justify-center rounded-control border border-border bg-surface px-6 font-semibold text-brand-700 transition hover:border-brand-500 dark:border-slate-700 dark:bg-slate-900 dark:text-brand-100">
                  Explore degree programs
                </Link>
              </div>
              <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted dark:text-slate-400">
                <li>✓ Accessible (WCAG 2.2)</li>
                <li>✓ Dark mode</li>
                <li>✓ Works on your phone</li>
              </ul>
            </div>

            {/* Illustrative app preview */}
            <div aria-hidden className="relative mx-auto w-full max-w-md">
              <div className="rounded-2xl border border-border bg-surface p-5 pb-16 shadow-xl dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-muted dark:text-slate-400">Period 2026-2</p>
                    <p className="font-semibold">My grades</p>
                  </div>
                  <span className="rounded-full bg-green-50 px-2 py-0.5 text-xs font-semibold text-success dark:bg-green-950 dark:text-green-300">
                    Average 8.37
                  </span>
                </div>
                <ul className="flex flex-col gap-4">
                  {preview.map((m) => (
                    <li key={m.course} className="flex flex-col gap-1.5">
                      <div className="flex justify-between text-sm">
                        <span>{m.course}</span>
                        <span className="font-semibold">{m.grade.toFixed(2)}</span>
                      </div>
                      <div className="h-2 rounded-full bg-brand-50 dark:bg-slate-800">
                        <div className="h-2 rounded-full bg-brand-700 dark:bg-brand-300" style={{ width: `${m.grade * 10}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="absolute -bottom-7 -left-3 flex items-center gap-3 rounded-card bg-brand-900 px-4 py-3 text-sm text-white shadow-lg md:-left-10">
                <span className="text-lg">🔔</span>
                <span>
                  <strong className="block">Grade published</strong>
                  Web Programming · Midterm 2: 9.50
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section aria-labelledby="title-features" className="mx-auto max-w-6xl px-4 py-16">
          <h2 id="title-features" className="text-center text-3xl font-bold">Everything you need for the semester</h2>
          <p className="mx-auto mt-2 max-w-2xl text-center text-muted dark:text-slate-400">
            Fewer emails and spreadsheets; more time to learn and teach.
          </p>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {features.map((f) => (
              <li key={f.title} className="rounded-card border border-border bg-surface p-6 transition hover:-translate-y-1 hover:shadow-md dark:border-slate-800 dark:bg-slate-900">
                <span aria-hidden className="grid size-11 place-items-center rounded-full bg-brand-50 text-xl text-brand-700 dark:bg-slate-800 dark:text-brand-100">
                  {f.icon}
                </span>
                <h3 className="mt-4 font-semibold">{f.title}</h3>
                <p className="mt-1 text-sm text-muted dark:text-slate-400">{f.text}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Roles */}
        <section aria-labelledby="title-roles" className="bg-surface py-16 dark:bg-slate-900">
          <div className="mx-auto max-w-6xl px-4">
            <h2 id="title-roles" className="text-center text-3xl font-bold">One platform, three roles</h2>
            <ul className="mt-10 grid gap-5 md:grid-cols-3">
              {roles.map((r) => (
                <li key={r.role} className="rounded-card border border-border bg-surface-subtle p-6 dark:border-slate-800 dark:bg-slate-950">
                  <h3 className="text-lg font-semibold text-brand-700 dark:text-brand-100">{r.role}</h3>
                  <ul className="mt-3 flex flex-col gap-2 text-sm">
                    {r.points.map((p) => (
                      <li key={p} className="flex gap-2">
                        <span aria-hidden className="text-success">✓</span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Final call to action */}
        <section className="mx-auto max-w-6xl px-4 py-16">
          <div className="flex flex-col items-center gap-4 rounded-2xl bg-brand-700 px-6 py-12 text-center text-white dark:bg-brand-900">
            <h2 className="text-2xl font-bold md:text-3xl">Ready to check your semester?</h2>
            <p className="max-w-xl text-brand-100">Sign in with your university email and find everything in one place.</p>
            <Link href="/login" className="flex min-h-12 items-center rounded-control bg-white px-6 font-semibold text-brand-900 transition hover:bg-brand-50">
              Sign in
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-border py-8 text-sm text-muted dark:border-slate-800 dark:text-slate-400">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 md:flex-row md:justify-between">
          <p>Central University of Ecuador · Information Systems Engineering</p>
          <p>Web Programming Project · 2026</p>
        </div>
      </footer>
    </div>
  );
}

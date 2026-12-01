"use client";
/** Mobile-first navigation — Milisen Narváez. Use a bottom bar on mobile, a sidebar on desktop, and aria-current to identify the active page. */
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@prisma/client";
import { cn } from "@/lib/cn";

type NavigationLink = { href: string; text: string; icon: string };

const linksByRole: Record<Role, NavigationLink[]> = {
  ADMIN: [
    { href: "/dashboard", text: "Home", icon: "⌂" },
    { href: "/admin", text: "Administration", icon: "⚙" },
    { href: "/demo/mui", text: "Reports", icon: "▤" },
    { href: "/demo/ai", text: "AI assistant", icon: "✦" },
  ],
  TEACHER: [
    { href: "/dashboard", text: "Home", icon: "⌂" },
    { href: "/teacher/grades", text: "Grades", icon: "✎" },
    { href: "/teacher/attendance", text: "Attendance", icon: "✓" },
    { href: "/demo/ai", text: "AI assistant", icon: "✦" },
  ],
  STUDENT: [
    { href: "/dashboard", text: "Home", icon: "⌂" },
    { href: "/student/grades", text: "My grades", icon: "★" },
    { href: "/announcements", text: "Announcements", icon: "✉" },
    { href: "/demo/ai", text: "AI assistant", icon: "✦" },
  ],
};

export function Navigation({ role }: { role: Role }) {
  const pathname = usePathname();
  const links = linksByRole[role];
  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <>
      {/* Desktop */}
      <nav aria-label="Main navigation" className="hidden w-56 shrink-0 flex-col gap-1 border-r border-border bg-surface p-3 md:flex dark:border-slate-800 dark:bg-slate-900">
        {links.map((e) => (
          <Link
            key={e.href}
            href={e.href}
            aria-current={active(e.href) ? "page" : undefined}
            className={cn(
              "flex min-h-touch items-center gap-3 rounded-control px-3 text-sm font-medium",
              active(e.href) ? "bg-brand-700 text-white" : "text-text hover:bg-brand-50 dark:text-slate-200 dark:hover:bg-slate-800",
            )}
          >
            <span aria-hidden>{e.icon}</span>
            {e.text}
          </Link>
        ))}
      </nav>

      {/* Mobile */}
      <nav aria-label="Main navigation" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-surface md:hidden dark:border-slate-800 dark:bg-slate-900">
        {links.map((e) => (
          <Link
            key={e.href}
            href={e.href}
            aria-current={active(e.href) ? "page" : undefined}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium",
              active(e.href) ? "text-brand-700 dark:text-brand-100" : "text-muted dark:text-slate-400",
            )}
          >
            <span aria-hidden className="text-lg">{e.icon}</span>
            {e.text}
          </Link>
        ))}
      </nav>
    </>
  );
}

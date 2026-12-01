/** Private layout — Cristopher Alquinga. The server session check supplements the proxy route protection. */
import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/authz";
import { Navigation } from "@/components/ui/Navigation";
import { ThemeToggle } from "@/components/ui/Theme";
import { SignOutButton } from "@/components/SignOutButton";
import { NotificationBell } from "@/components/app/NotificationBell";
import { PeriodSelector } from "@/components/app/PeriodSelector";

const roleLabel = { ADMIN: "Administrator", TEACHER: "Teacher", STUDENT: "Student" } as const;

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-border bg-surface/95 px-4 py-2 backdrop-blur dark:border-slate-800 dark:bg-slate-900/95">
        <div className="min-w-0">
          <p className="truncate font-semibold text-brand-900 dark:text-white">{user.name}</p>
          <p className="text-xs text-muted dark:text-slate-400">{roleLabel[user.role]}</p>
        </div>
        <div className="flex items-center gap-1">
          <PeriodSelector />
          <NotificationBell />
          <ThemeToggle />
          <SignOutButton />
        </div>
      </header>
      <div className="flex flex-1">
        <Navigation role={user.role} />
        {/* pb-20 leaves room for the mobile bottom navigation */}
        <div className="min-w-0 flex-1 pb-20 md:pb-0">{children}</div>
      </div>
    </div>
  );
}

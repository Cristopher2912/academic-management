"use client";
/** Administration panel — Cristopher Alquinga. CSR loads interactive, authenticated data through TanStack Query and the REST API. */
import { useState } from "react";
import { cn } from "@/lib/cn";
import { UsersTab } from "./UsersTab";
import { CoursesTab } from "./CoursesTab";
import { EnrollmentsTab } from "./EnrollmentsTab";
import { AnnouncementsTab } from "./AnnouncementsTab";

const tabs = [
  { id: "users", text: "Users", Component: UsersTab },
  { id: "courses", text: "Courses", Component: CoursesTab },
  { id: "enrollments", text: "Enrollments", Component: EnrollmentsTab },
  { id: "announcements", text: "Announcements", Component: AnnouncementsTab },
] as const;

export function AdminPanel() {
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]["id"]>("users");
  const ActiveComponent = tabs.find((p) => p.id === activeTab)!.Component;

  // Accessible tabs support Left and Right Arrow navigation.
  const onKeyboardNavigation = (e: React.KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const i = tabs.findIndex((p) => p.id === activeTab);
    const nextTab = tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length].id;
    setActiveTab(nextTab);
    e.currentTarget.querySelector<HTMLButtonElement>(`#tab-${nextTab}`)?.focus();
  };

  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Administration sections" onKeyDown={onKeyboardNavigation} className="flex gap-1 overflow-x-auto border-b border-border dark:border-slate-800">
        {tabs.map((p) => (
          <button
            key={p.id}
            role="tab"
            id={`tab-${p.id}`}
            aria-selected={activeTab === p.id}
            aria-controls={`panel-${p.id}`}
            tabIndex={activeTab === p.id ? 0 : -1}
            onClick={() => setActiveTab(p.id)}
            className={cn(
              "min-h-touch whitespace-nowrap border-b-2 px-4 text-sm font-semibold",
              activeTab === p.id ? "border-brand-700 text-brand-700 dark:border-brand-300 dark:text-brand-100" : "border-transparent text-muted",
            )}
          >
            {p.text}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${activeTab}`} aria-labelledby={`tab-${activeTab}`}>
        <ActiveComponent />
      </div>
    </div>
  );
}

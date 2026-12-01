"use client";
import { useActionState } from "react";
import { requestAnalysis, type AIState } from "./actions";
import { Button } from "@/components/ui/Button";
import { Alert, Badge } from "@/components/ui/Feedback";

const sections = [
  { key: "strengths", title: "Strengths", icon: "✓", color: "text-success dark:text-green-300" },
  { key: "alerts", title: "Alerts", icon: "!", color: "text-warning dark:text-amber-300" },
  { key: "recommendations", title: "Recommendations", icon: "→", color: "text-brand-700 dark:text-brand-100" },
] as const;

export function AIAnalyzer({ studentId }: { studentId: string }) {
  const [state, action, generating] = useActionState<AIState, FormData>(requestAnalysis, {});
  const a = state.analysis;

  return (
    <div className="flex flex-col gap-4">
      <form action={action}>
        <input type="hidden" name="studentId" value={studentId} />
        <Button type="submit" loading={generating}>
          {generating ? "Analyzing..." : a ? "Analyze again" : "Analyze performance"}
        </Button>
      </form>

      {state.error && <Alert tone="error">{state.error}</Alert>}

      {a && (
        <article aria-live="polite" className="flex animate-appear flex-col gap-4 rounded-card border border-brand-300 bg-brand-50 p-4 md:p-6 dark:border-brand-700 dark:bg-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Performance analysis</h2>
            <Badge tone={state.source === "ai" ? "info" : "warning"}>
              {state.source === "ai" ? "✦ Written with AI (Gemini)" : "Calculated with rules"}
            </Badge>
          </div>
          <p className="leading-relaxed">{a.summary}</p>

          <div className="grid gap-4 md:grid-cols-3">
            {sections.map((s) =>
              a[s.key].length ? (
                <section key={s.key} className="rounded-control bg-surface p-4 dark:bg-slate-900">
                  <h3 className={`mb-2 flex items-center gap-2 font-semibold ${s.color}`}>
                    <span aria-hidden>{s.icon}</span>
                    {s.title}
                  </h3>
                  <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm">
                    {a[s.key].map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </section>
              ) : null,
            )}
          </div>
          <p className="text-xs text-muted dark:text-slate-400">
            Guidance only: this does not replace the teacher&apos;s assessment.
          </p>
        </article>
      )}
    </div>
  );
}

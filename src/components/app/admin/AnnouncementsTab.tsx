"use client";
// Publishing an announcement invalidates ISR for /announcements.
import { useState } from "react";
import Link from "next/link";
import { useResourceMutation, sendJson } from "@/lib/query/hooks";
import { Card, CardTitle } from "@/components/ui/Card";
import { Input } from "@/components/ui/Field";
import { Button } from "@/components/ui/Button";

export function AnnouncementsTab() {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const publish = useResourceMutation("announcements", (d: object) => sendJson("/api/announcements", "POST", d), "Announcement published. /announcements will regenerate on the next visit.");

  return (
    <Card className="flex max-w-2xl flex-col gap-3">
      <CardTitle>Publish announcement</CardTitle>
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          publish.mutate({ title, content }, { onSuccess: () => { setTitle(""); setContent(""); } });
        }}
      >
        <Input label="Title" required minLength={5} value={title} onChange={(e) => setTitle(e.target.value)} />
        <div className="flex flex-col gap-1">
          <label htmlFor="content-announcement" className="text-sm font-medium">Content</label>
          <textarea
            id="content-announcement"
            required
            minLength={10}
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="rounded-control border border-border bg-surface p-3 dark:border-slate-700 dark:bg-slate-900"
          />
        </div>
        <Button type="submit" loading={publish.isPending} className="self-start">Publish</Button>
      </form>
      <Link href="/announcements" target="_blank" className="text-sm text-brand-700 underline dark:text-brand-100">
        Open /announcements (ISR) in another tab
      </Link>
    </Card>
  );
}

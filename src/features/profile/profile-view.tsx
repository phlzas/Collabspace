"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, CheckCircle2, Clock3, FileText, Pencil, UserRound } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { profileService } from "@/lib/api/services/profile";
import { records, pretty } from "@/lib/api/services/workspace";
import { normalizeFile, formatSize, formatDate } from "@/features/files/types";

type Row = Record<string, unknown>;
type Tab = "overview" | "tasks" | "files";

function row(value: unknown): Row {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Row : {};
}

function count(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function initials(name: string): string {
  return name.split(/\s+/u).filter(Boolean).slice(0, 2).map((part) => part[0]?.toUpperCase()).join("") || "U";
}

function tabFromLocation(value: Tab, setValue: (next: Tab) => void, current: Tab, children: ReactNode) {
  return <button type="button" role="tab" aria-selected={current === value} className={current === value ? "active" : ""} onClick={() => setValue(value)}>{children}</button>;
}

export function ProfileView() {
  const [tab, setTab] = useState<Tab>("overview");
  const me = useQuery({ queryKey: ["profile", "me"], queryFn: profileService.me, staleTime: 60_000 });
  const tasks = useQuery({ queryKey: ["profile", "tasks"], queryFn: profileService.tasks, enabled: tab === "tasks", staleTime: 30_000 });
  const files = useQuery({ queryKey: ["profile", "files"], queryFn: profileService.files, enabled: tab === "files", staleTime: 30_000 });
  const payload = row(me.data);
  const user = row(payload.user ?? payload);
  const stats = row(payload.stats);
  const name = String(user.name ?? "Workspace member");
  const recent = records(payload.recent_activities);
  const taskRows = records(tasks.data);
  const fileRows = records(files.data).map(normalizeFile);
  const done = taskRows.filter((task) => /complete|done/u.test(String(task.status ?? "").toLowerCase()));
  const pending = taskRows.filter((task) => !/complete|done/u.test(String(task.status ?? "").toLowerCase()));

  return <div className="profile-page">
    <header className="profile-hero">
      <Avatar className="profile-avatar"><AvatarImage src={typeof user.avatar_url === "string" ? user.avatar_url : undefined} alt="" /><AvatarFallback>{initials(name)}</AvatarFallback></Avatar>
      <div className="profile-identity"><h1>{name}</h1><p>{pretty(user.job_title ?? user.role)} <span>·</span> Joined {user.created_at ? formatDate(String(user.created_at)) : "recently"}</p></div>
      <Link href="/settings/profile" className="button-secondary"><Pencil size={15} /> Edit profile</Link>
    </header>

    {me.isError ? <ErrorState title="Profile unavailable" message={me.error instanceof Error ? me.error.message : "Could not load your profile."} onRetry={() => void me.refetch()} /> : null}
    {me.isLoading ? <div className="profile-loading"><Skeleton className="h-20 w-20 rounded-full" /><Skeleton className="h-20 w-full" /></div> : <>
      <div className="profile-stats"><article><span><CheckCircle2 size={17} /></span><small>Completed tasks</small><strong>{count(stats.completed_tasks)}</strong></article><article><span><Clock3 size={17} /></span><small>Hours worked</small><strong>{count(stats.hours_worked)}</strong></article></div>
      <div className="profile-tabs" role="tablist" aria-label="Profile sections">
        {tabFromLocation("overview", setTab, tab, <>Overview</>)}
        {tabFromLocation("tasks", setTab, tab, <>Tasks</>)}
        {tabFromLocation("files", setTab, tab, <>Files</>)}
      </div>

      {tab === "overview" ? <div className="profile-overview">
        <section className="panel"><h2>About</h2><p>{pretty(user.about ?? "Add a short introduction to your profile settings.")}</p><div className="profile-facts"><span><UserRound size={15} /> {pretty(user.email)}</span><span><CalendarDays size={15} /> {pretty(row(user.current_project).name ?? user.current_project)}</span></div></section>
        <section className="panel"><h2>Recent activity</h2>{recent.length ? <ul className="profile-activity">{recent.map((activity, index) => <li key={String(activity.id ?? index)}><FileText size={14} /><span>{pretty(activity.description ?? activity.action)}</span><time>{formatDate(String(activity.created_at ?? ""))}</time></li>)}</ul> : <p className="muted">Your recent project and task activity will appear here.</p>}</section>
      </div> : null}

      {tab === "tasks" ? <section className="profile-task-columns">
        <TaskGroup title="To do" rows={pending} loading={tasks.isLoading} error={tasks.isError ? tasks.error : null} tone="todo" onRetry={() => void tasks.refetch()} />
        <TaskGroup title="Done" rows={done} loading={tasks.isLoading} error={null} tone="done" onRetry={() => void tasks.refetch()} />
      </section> : null}

      {tab === "files" ? <section className="profile-file-grid" aria-label="Profile files">
        {files.isLoading ? <><Skeleton className="h-16 w-full" /><Skeleton className="h-16 w-full" /><Skeleton className="h-16 w-full" /></> : files.isError ? <ErrorState title="Files unavailable" message={files.error instanceof Error ? files.error.message : "Could not load your files."} onRetry={() => void files.refetch()} /> : fileRows.length ? fileRows.map((file) => <a className="profile-file" key={file.id} href={file.url || `/api/gateway/files/${encodeURIComponent(file.id)}/download`} target="_blank" rel="noreferrer"><span className="profile-file-icon"><FileText size={19} /></span><span><b>{file.name}</b><small>By {file.uploader} · {formatSize(file.size)} · {formatDate(file.createdAt)}</small></span><span aria-hidden="true">↓</span></a>) : <div className="empty-panel">No files are associated with your profile yet.</div>}
      </section> : null}
    </>}
  </div>;
}

function TaskGroup({ title, rows, loading, error, tone, onRetry }: { title: string; rows: Row[]; loading: boolean; error: Error | null; tone: string; onRetry: () => void }) {
  return <section className={`panel profile-task-group profile-task-${tone}`}><header><h2>{title}</h2><span>{rows.length}</span></header>{loading ? <div className="space-y-3 p-4"><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-4/5" /><Skeleton className="h-4 w-2/3" /></div> : error ? <div className="p-4"><p>{error.message}</p><button className="button-secondary" onClick={onRetry}>Try again</button></div> : rows.length ? rows.map((task, index) => <article key={String(task.id ?? index)}><span>{pretty(task.name ?? task.title)}</span><small>{pretty(row(task.project).name ?? task.project_name ?? task.status)}</small></article>) : <p className="muted profile-empty">No {title.toLowerCase()} tasks.</p>}</section>;
}

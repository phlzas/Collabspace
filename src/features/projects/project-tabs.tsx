"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { FolderOpen, LayoutDashboard, ListTodo, Users } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { workspaceApi, pretty } from "@/lib/api/services/workspace";
import { queryKeys } from "@/lib/api/queryKeys";

const TABS = [
  { name: "Overview", suffix: "", Icon: LayoutDashboard },
  { name: "Tasks", suffix: "/tasks", Icon: ListTodo },
  { name: "Teams", suffix: "/teams", Icon: Users },
  { name: "Files", suffix: "/files", Icon: FolderOpen },
] as const;

export function ProjectTabs() {
  const { id } = useParams<{ id: string }>();
  const pathname = usePathname();
  const base = `/projects/${encodeURIComponent(id)}`;
  const projectQuery = useQuery({ queryKey: queryKeys.projects.detail(decodeURIComponent(id)), queryFn: () => workspaceApi.project(decodeURIComponent(id)) });
  const payload = projectQuery.data !== null && typeof projectQuery.data === "object" ? projectQuery.data as Record<string, unknown> : {};
  const project = payload.project ?? payload.data ?? projectQuery.data;
  const data = project !== null && typeof project === "object" ? project as Record<string, unknown> : {};
  const name = pretty(data.name ?? `Project ${id}`);
  const start = pretty(data.start_date ?? data.startDate);
  const deadline = pretty(data.deadline ?? data.due_date ?? data.end_date);
  const progress = Math.max(0, Math.min(100, Number(data.progress ?? data.completion ?? 0)));

  return (
    <>
    <div className="project-context">
      <div className="project-context-title"><Link href="/projects">Projects</Link><span>›</span><h2>{name}</h2><span className="project-progress-badge">{progress}% Completed</span></div>
      <div className="project-date-card"><strong>Due Date</strong><i><em style={{ width: `${progress}%` }} /></i><small><span>Start: {start}</span><span>Deadline: {deadline}</span></small></div>
    </div>
    <nav className="project-tabs" aria-label="Project sections">
      {TABS.map(({ name, suffix, Icon }) => {
        const href = `${base}${suffix}`;
        const active = pathname === href;
        return (
          <Link
            key={name}
            href={href}
            aria-current={active ? "page" : undefined}
            style={
              active
                ? { color: "var(--color-primary)", borderBottomColor: "var(--color-primary)" }
                : undefined
            }
          >
            <Icon size={16} aria-hidden="true" />
            {name}
          </Link>
        );
      })}
    </nav>
    </>
  );
}

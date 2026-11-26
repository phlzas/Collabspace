"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { FolderOpen, LayoutDashboard, ListTodo, Users } from "lucide-react";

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

  return (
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
  );
}

"use client";

import { FolderKanban, LayoutDashboard, ListTodo, MessageCircle, Video, ChartNoAxesCombined } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const nav = [
  ["Dashboard", "/", LayoutDashboard],
  ["Projects", "/projects", FolderKanban],
  ["Tasks", "/tasks", ListTodo],
  ["Chats", "/chats", MessageCircle],
  ["Meetings", "/meetings", Video],
  ["Reports", "/reports", ChartNoAxesCombined],
] as const;

/**
 * Primary navigation shared by every breakpoint. The existing `.main-nav`
 * rules turn it into a compact scrollable row at mobile widths.
 */
export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="main-nav" aria-label="Primary">
      {nav.map(([label, href, Icon]) => {
        const active = pathname === href || (href !== "/" && pathname.startsWith(href));
        return (
          <Link
            key={href}
            href={href}
            className={`nav-link ${active ? "active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <Icon size={16} aria-hidden="true" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

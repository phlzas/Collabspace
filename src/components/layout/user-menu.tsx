"use client";

import Link from "next/link";
import {
  Bell,
  ChevronDown,
  KeyRound,
  LogOut,
  MessageCircle,
  Settings2,
  UserRound,
  Video,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { User } from "@/types/entities";

const settingsLinks = [
  { href: "/settings/profile", label: "Profile", icon: UserRound },
  { href: "/settings/password", label: "Password", icon: KeyRound },
  { href: "/settings/notifications", label: "Notifications", icon: Bell },
  { href: "/settings/workspace", label: "Workspace settings", icon: Settings2 },
  { href: "/settings/meetings", label: "Meeting settings", icon: Video },
  { href: "/settings/chat", label: "Chat settings", icon: MessageCircle },
] as const;

function initials(name: string | undefined): string {
  if (name === undefined || name.trim() === "") return "U";
  const parts = name.trim().split(/\s+/u).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return (parts[0] ?? "").slice(0, 2).toUpperCase();
  return `${(parts[0] ?? "").slice(0, 1)}${(parts.at(-1) ?? "").slice(0, 1)}`.toUpperCase();
}

export interface UserMenuProps {
  readonly user: User | null;
  readonly onSignOut: () => void | Promise<void>;
}

/** Account trigger and settings menu with pointer-outside and Escape dismissal. */
export function UserMenu({ user, onSignOut }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      const target = event.target;
      if (target instanceof Node && wrapRef.current?.contains(target)) return;
      setOpen(false);
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="user-wrap" ref={wrapRef}>
      <button
        type="button"
        className="user-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
        onClick={() => setOpen((value) => !value)}
      >
        <Avatar className="user-avatar">
          {user?.avatarUrl === undefined ? null : (
            <AvatarImage src={user.avatarUrl} alt="" />
          )}
          <AvatarFallback>{initials(user?.name)}</AvatarFallback>
        </Avatar>
        <span className="user-label">
          <b>{user?.name ?? "Your account"}</b>
          <small>{user?.role ?? "Workspace member"}</small>
        </span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>

      {open ? (
        <div className="user-menu" role="menu" aria-label="Account settings">
          {settingsLinks.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} role="menuitem" onClick={() => setOpen(false)}>
              <Icon size={15} aria-hidden="true" />
              {label}
            </Link>
          ))}
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              void onSignOut();
            }}
          >
            <LogOut size={15} aria-hidden="true" />
            Sign out
          </button>
        </div>
      ) : null}
    </div>
  );
}

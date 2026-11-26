"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { notificationsService } from "@/lib/api/services/notifications";
import type { Notification } from "@/types/entities";

export interface NotificationsPopoverProps {
  readonly unread: number;
  readonly onUnreadChange?: (count: number) => void;
}

/** Bell trigger with a dismissible notification panel driven by the real API. */
export function NotificationsPopover({ unread, onUnreadChange }: NotificationsPopoverProps) {
  const [open, setOpen] = useState(false);
  const [marking, setMarking] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationsService.list(),
    enabled: open,
  });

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

  async function markAllRead() {
    setMarking(true);
    try {
      await notificationsService.markAllRead();
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
      onUnreadChange?.(0);
    } finally {
      setMarking(false);
    }
  }

  const items: readonly Notification[] = query.data ?? [];

  return (
    <div className="user-wrap" ref={wrapRef}>
      <button
        type="button"
        className="icon-button notification-link"
        aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Bell size={18} aria-hidden="true" />
        {unread > 0 ? <i aria-hidden="true" /> : null}
      </button>

      {open ? (
        <div className="notifications-popover" role="dialog" aria-label="Notifications">
          <div className="notifications-head">
            <strong>Notifications</strong>
            {unread > 0 ? (
              <button
                type="button"
                className="button-quiet"
                onClick={() => void markAllRead()}
                disabled={marking}
              >
                <CheckCheck size={14} aria-hidden="true" />
                Mark all read
              </button>
            ) : null}
          </div>

          {query.isLoading ? (
            <div className="table-loading" role="status" aria-busy="true">
              {[0, 1, 2].map((index) => <span key={index} />)}
            </div>
          ) : query.isError ? (
            <p className="muted">Notifications could not be loaded.</p>
          ) : items.length === 0 ? (
            <p className="muted">You’re all caught up.</p>
          ) : (
            <ul className="notifications-list">
              {items.map((item) => (
                <li key={item.id} className={item.read ? undefined : "unread"}>
                  {item.link === undefined ? (
                    <div>
                      <strong>{item.title}</strong>
                      {item.body === undefined ? null : <span>{item.body}</span>}
                    </div>
                  ) : (
                    <Link href={item.link} onClick={() => setOpen(false)}>
                      <strong>{item.title}</strong>
                      {item.body === undefined ? null : <span>{item.body}</span>}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}

          <Link
            className="notifications-footer"
            href="/settings/notifications"
            onClick={() => setOpen(false)}
          >
            Notification settings
          </Link>
        </div>
      ) : null}
    </div>
  );
}

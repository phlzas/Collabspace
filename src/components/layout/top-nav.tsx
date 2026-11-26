"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { GlobalSearch } from "@/components/layout/global-search";
import { MobileNav } from "@/components/layout/mobile-nav";
import { NotificationsPopover } from "@/components/layout/notifications-popover";
import { UserMenu } from "@/components/layout/user-menu";
import { request } from "@/lib/api/client";
import { useAuth } from "@/lib/hooks/use-auth";

export function TopNav() {
  const router = useRouter();
  const { user, refresh } = useAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    void refresh();
    void request<{ count?: number }>("/notifications/unread-count")
      .then((value) => setUnread(value.count ?? 0))
      .catch(() => undefined);
  }, [refresh]);

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="topbar">
      <Link className="brand" href="/">
        <span className="brand-mark">C</span>
        <span>Collab<span className="brand-accent">Space</span></span>
      </Link>
      <MobileNav />
      <div className="top-actions">
        <GlobalSearch />
        <NotificationsPopover unread={unread} onUnreadChange={setUnread} />
        <UserMenu user={user} onSignOut={signOut} />
      </div>
    </header>
  );
}

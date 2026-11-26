"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "@/lib/hooks/use-auth";
import type { Role } from "@/types/entities";

export interface RoleGuardProps {
  readonly allow: readonly Role[];
  readonly children: ReactNode;
  readonly fallback?: ReactNode;
}

/** Renders children only after the session resolves to an allowed role. */
export function RoleGuard({ allow, children, fallback = null }: RoleGuardProps) {
  const { user, refresh } = useAuth();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    let active = true;
    void refresh().finally(() => {
      if (active) setChecked(true);
    });
    return () => {
      active = false;
    };
  }, [refresh]);

  if (!checked) return null;
  if (user !== null && allow.includes(user.role)) return <>{children}</>;
  return <>{fallback}</>;
}

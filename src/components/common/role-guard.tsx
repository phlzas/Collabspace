"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { redirectToLogin } from "@/lib/auth/client-redirect";
import { useAuth } from "@/lib/hooks/use-auth";
import type { Role } from "@/types/entities";

export interface RoleGuardProps {
  readonly allow: readonly Role[];
  readonly children: ReactNode;
  readonly fallback?: ReactNode;
}

/** Renders children only after the session resolves to an allowed role. */
export function RoleGuard({ allow, children }: RoleGuardProps) {
  const { user, status, refresh } = useAuth();
  const router = useRouter();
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

  if (typeof window !== "undefined") {
    const insufficientRole = user !== null && status === "valid";
    const reason = insufficientRole
      ? "insufficient-role"
      : status === "unavailable"
        ? "session-unavailable"
        : status === "invalid"
          ? "session-expired"
          : "auth-required";
    redirectToLogin(reason, {
      redirectTo: insufficientRole ? null : `${window.location.pathname}${window.location.search}`,
      navigate: (url) => router.replace(url),
      reset: !insufficientRole,
    });
  }
  return null;
}

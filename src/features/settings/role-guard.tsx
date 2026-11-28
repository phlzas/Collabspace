"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { authService } from "@/lib/api/services/auth";
import { ApiError } from "@/lib/api/errors";
import { queryKeys } from "@/lib/api/queryKeys";
import { redirectToLogin } from "@/lib/auth/client-redirect";
import { permissions, type PermissionAction } from "@/lib/auth/permissions";

export interface RoleGuardProps {
  readonly action: PermissionAction;
  readonly label: string;
  readonly children: ReactNode;
}

/**
 * Client-side companion to the route gate. It reads the session and asks the
 * single authorization module for a decision; it never mutates either one.
 */
export function RoleGuard({ action, label, children }: RoleGuardProps) {
  const router = useRouter();
  const session = useQuery({
    queryKey: queryKeys.auth.session(),
    queryFn: () => authService.session(),
  });

  if (session.isPending) {
    return (
      <div className="form-stack" aria-busy="true" aria-label="Checking access">
        <Skeleton className="h-3 w-40" />
        <Skeleton className="h-control w-full" />
        <Skeleton className="h-control w-full" />
      </div>
    );
  }

  if (session.isError) {
    const status = session.error instanceof ApiError ? session.error.status : 0;
    if (status === 401 || status === 503) {
      if (typeof window !== "undefined") {
        redirectToLogin(status === 401 ? "session-expired" : "session-unavailable", {
          navigate: (url) => router.replace(url),
          reset: status === 401,
        });
      }
      return null;
    }
    return (
      <ErrorState
        title="Access check failed"
        message={`We couldn't verify access to ${label}. Try again.`}
        onRetry={() => {
          void session.refetch();
        }}
      />
    );
  }

  const user = session.data?.user ?? null;
  if (!permissions.can(user, action)) {
    if (typeof window !== "undefined") {
      redirectToLogin("insufficient-role", {
        redirectTo: null,
        navigate: (url) => router.replace(url),
        reset: false,
      });
    }
    return null;
  }

  return <>{children}</>;
}

"use client";

import { useQuery } from "@tanstack/react-query";
import { ShieldAlert } from "lucide-react";
import type { ReactNode } from "react";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { authService } from "@/lib/api/services/auth";
import { queryKeys } from "@/lib/api/queryKeys";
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
    return (
      <ErrorState
        title="Access check unavailable"
        message={
          session.error instanceof Error
            ? session.error.message
            : "The session could not be verified. Try again."
        }
        onRetry={() => {
          void session.refetch();
        }}
      />
    );
  }

  const user = session.data?.user ?? null;
  if (!permissions.can(user, action)) {
    return (
      <div className="error-panel" role="alert">
        <ShieldAlert className="mx-auto mb-3 h-6 w-6 text-destructive" aria-hidden="true" />
        <h3>Access restricted</h3>
        <p>Your workspace role does not allow access to {label}.</p>
      </div>
    );
  }

  return <>{children}</>;
}

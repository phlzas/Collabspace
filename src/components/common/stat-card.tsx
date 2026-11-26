import type { ReactNode } from "react";
import { Skeleton } from "@/components/ui/skeleton";

export interface StatCardProps {
  readonly label: string;
  readonly value: ReactNode;
  readonly icon?: ReactNode;
  readonly hint?: ReactNode;
  readonly loading?: boolean;
}

/** Single KPI tile using the Figma `.stat-card` surface. */
export function StatCard({ label, value, icon, hint, loading = false }: StatCardProps) {
  if (loading) {
    return (
      <article className="stat-card" aria-busy="true">
        <div className="stat-top"><Skeleton className="h-3 w-2/3" /></div>
        <span className="stat-value-skeleton" />
      </article>
    );
  }

  return (
    <article className="stat-card">
      <div className="stat-top">
        <span>{label}</span>
        {icon === undefined ? null : <i aria-hidden="true">{icon}</i>}
      </div>
      <strong>{value}</strong>
      {hint === undefined ? null : <small>{hint}</small>}
    </article>
  );
}

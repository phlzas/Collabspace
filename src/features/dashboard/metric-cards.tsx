import { ArrowUpRight } from "lucide-react";
import { pretty } from "@/lib/api/services/workspace";
import type { MetricCardData } from "./dashboard-data";

export function MetricCards({ metrics }: { readonly metrics: readonly MetricCardData[] }) {
  return (
    <section className="dashboard-metrics" aria-label="Workspace task summary">
      {metrics.map(({ title, amount, foot, icon: Icon, tone }) => {
        const display =
          amount === undefined
            ? "—"
            : title === "Completion Rate" && !String(amount).endsWith("%")
              ? `${pretty(amount)}%`
              : pretty(amount);

        return (
          <article className={`dashboard-metric metric-${tone}`} key={title}>
            <div className="metric-label">
              {title}
              <span className="metric-icon"><Icon size={16} aria-hidden="true" /></span>
            </div>
            <strong>{display}</strong>
            <small>
              {foot !== undefined ? (
                <>
                  <span className="metric-trend">
                    <ArrowUpRight size={12} aria-hidden="true" />
                    {pretty(foot)}
                  </span>
                  from last month
                </>
              ) : title === "Completion Rate" && amount !== undefined ? (
                <span className="metric-gauge" aria-hidden="true" />
              ) : (
                <>
                  <span className="metric-dot" aria-hidden="true" />
                  Across your workspace
                </>
              )}
            </small>
          </article>
        );
      })}
    </section>
  );
}

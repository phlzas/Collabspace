"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { PageHeading } from "@/components/common/page-heading";
import { RecordsTable } from "@/components/common/records-table";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { records, workspaceApi } from "@/lib/api/services/workspace";

const tabs = ["projects", "tasks", "teams", "users"] as const;
type ReportTab = (typeof tabs)[number];

function title(tab: ReportTab): string {
  return `${tab.charAt(0).toUpperCase()}${tab.slice(1)}`;
}

export function ReportsView() {
  const [tab, setTab] = useState<ReportTab>("projects");
  const query = useQuery({ queryKey: ["reports", tab], queryFn: () => workspaceApi.reports(tab) });
  const rows = records(query.data);

  return (
    <>
      <PageHeading
        eyebrow="INSIGHTS"
        title="Reports"
        description="Understand progress, workload, and team performance."
      />
      <div className="report-tabs" aria-label="Report type">
        {tabs.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={tab === item}
            className={tab === item ? "selected" : ""}
            onClick={() => setTab(item)}
          >
            {title(item)} report
          </button>
        ))}
      </div>
      <section className="panel">
        <div className="section-heading">
          <div>
            <h2>{title(tab)} overview</h2>
            <p>Live data from your workspace.</p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => { void query.refetch(); }}
            disabled={query.isFetching}
          >
            <RefreshCw size={15} aria-hidden="true" />
            Refresh
          </Button>
        </div>
        {query.isError ? (
          <ErrorState
            title={`${title(tab)} report unavailable`}
            message={query.error instanceof Error ? query.error.message : "Check your connection and try again."}
            onRetry={() => { void query.refetch(); }}
          />
        ) : query.isLoading ? (
          <div className="table-loading" aria-label="Loading report" aria-busy="true">
            {[0, 1, 2, 3, 4].map((index) => (
              <Skeleton key={index} className="h-3 w-4/5" />
            ))}
          </div>
        ) : (
          <RecordsTable rows={rows} empty={`No ${tab} data available for this period.`} />
        )}
      </section>
      <section className="panel report-note">
        <span className="eyebrow">DETAILED REPORT</span>
        <h2>Need a focused view?</h2>
        <p>
          Select a report above to review project progress, task completion, team activity, or personal
          productivity. Report visibility follows your workspace role.
        </p>
      </section>
    </>
  );
}

"use client";

import { useState } from "react";
import { RefreshCw } from "lucide-react";
import { RecordsTable } from "@/components/common/records-table";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/error-state";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { records } from "@/lib/api/services/workspace";
import { useSettingsSection } from "./use-settings-section";

export function AuditSection() {
  const { query } = useSettingsSection("audit");
  const [filter, setFilter] = useState("");

  const rows = records(query.data).filter((row) => {
    const term = filter.trim().toLowerCase();
    if (term === "") return true;
    return Object.values(row).some((value) => String(value).toLowerCase().includes(term));
  });

  return (
    <section className="grid gap-3" aria-label="Audit log">
      <div className="section-heading">
        <div>
          <h2>Recent activity</h2>
          <p>Recorded actions across the workspace.</p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => {
            void query.refetch();
          }}
          disabled={query.isFetching}
        >
          <RefreshCw size={15} aria-hidden="true" />
          Refresh
        </Button>
      </div>
      <Input
        aria-label="Filter audit log"
        placeholder="Filter by action, actor, or target"
        value={filter}
        onChange={(event) => setFilter(event.target.value)}
      />
      {query.isError ? (
        <ErrorState
          title="Audit log unavailable"
          message={
            query.error instanceof Error
              ? query.error.message
              : "The audit log could not be loaded. Try again."
          }
          onRetry={() => {
            void query.refetch();
          }}
        />
      ) : query.isPending ? (
        <div className="table-loading" aria-busy="true">
          {[0, 1, 2, 3].map((index) => (
            <Skeleton key={index} className="h-3 w-4/5" />
          ))}
        </div>
      ) : (
        <RecordsTable rows={rows} empty="No activity matches this filter." />
      )}
    </section>
  );
}

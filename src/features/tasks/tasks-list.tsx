"use client";

import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Columns3, LayoutList, RefreshCw, Search, Table2 } from "lucide-react";
import { PageHeading } from "@/components/common/page-heading";
import { SearchableSelect, type SearchableSelectOption } from "@/components/ui/searchable-select";
import { tasksService } from "@/lib/api/services/tasks";
import { records, pretty } from "@/lib/api/services/workspace";
import { queryKeys } from "@/lib/api/queryKeys";
import { useDebounce } from "@/lib/hooks/use-debounce";

type View = "kanban" | "list" | "table" | "timeline";

const STATUS_OPTIONS = ["Pending", "In Progress", "In Review", "Completed"] as const;
const PRIORITY_OPTIONS = ["Low", "Medium", "High", "Critical"] as const;
const STATUS_FILTER_OPTIONS: readonly SearchableSelectOption[] = [
  { value: "", label: "All statuses" },
  ...STATUS_OPTIONS.map((option) => ({ value: option, label: option })),
];
const PRIORITY_FILTER_OPTIONS: readonly SearchableSelectOption[] = [
  { value: "", label: "All priorities" },
  ...PRIORITY_OPTIONS.map((option) => ({ value: option, label: option })),
];
const PER_PAGE = 50;

interface PageData {
  readonly rows: Record<string, unknown>[];
  readonly total: number;
  readonly page: number;
  readonly perPage: number;
}

function readPage(data: unknown): PageData {
  const rows = records(data);
  let total = rows.length;
  let page = 1;
  let perPage = rows.length || PER_PAGE;

  if (data !== null && typeof data === "object" && !Array.isArray(data)) {
    const top = data as Record<string, unknown>;
    const candidates: Record<string, unknown>[] = [top];
    const nested = top["data"];
    if (nested !== null && typeof nested === "object" && !Array.isArray(nested)) {
      candidates.push(nested as Record<string, unknown>);
    }
    for (const candidate of candidates) {
      const candidateTotal = candidate["total"];
      const candidatePage = candidate["page"];
      const candidatePerPage = candidate["per_page"] ?? candidate["perPage"];
      if (typeof candidateTotal === "number") total = candidateTotal;
      if (typeof candidatePage === "number") page = candidatePage;
      if (typeof candidatePerPage === "number") perPage = candidatePerPage;
    }
  }

  return { rows, total, page, perPage };
}

function buildQuery(filters: { search: string; status: string; priority: string }): string {
  const params = new URLSearchParams();
  params.set("per_page", String(PER_PAGE));
  if (filters.search !== "") params.set("search", filters.search);
  if (filters.status !== "") params.set("status", filters.status);
  if (filters.priority !== "") params.set("priority", filters.priority);
  return params.toString();
}

function taskTitle(task: Record<string, unknown>): string {
  return pretty(task["title"] ?? task["name"]);
}

function taskDate(task: Record<string, unknown>): string {
  const value = task["due_date"] ?? task["dueDate"];
  return value === undefined || value === null || value === "" ? "No due date" : pretty(value);
}

export function TasksList() {
  const [searchInput, setSearchInput] = useState("");
  const search = useDebounce(searchInput, 300);
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [view, setView] = useState<View>("kanban");
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [search, status, priority]);

  const query = useMemo(
    () => buildQuery({ search, status, priority }),
    [search, status, priority],
  );

  const q = useQuery({
    queryKey: queryKeys.tasks.list({ search, status, priority, page: String(page) }),
    queryFn: () => tasksService.list(query),
  });

  const { rows, total, perPage } = readPage(q.data);
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  const timeline = useMemo(() => {
    const groups = new Map<string, Record<string, unknown>[]>();
    for (const task of rows) {
      const date = taskDate(task);
      const bucket = groups.get(date) ?? [];
      bucket.push(task);
      groups.set(date, bucket);
    }
    return [...groups.entries()].sort(([a], [b]) => {
      if (a === "No due date") return 1;
      if (b === "No due date") return -1;
      return a.localeCompare(b);
    });
  }, [rows]);

  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE"
        title="Tasks"
        description="See your work across every project and keep the next step clear."
      />

      <section className="panel">
        <div className="panel-toolbar">
          <label className="filter-search">
            <Search size={16} aria-hidden="true" />
            <input
              aria-label="Search tasks"
              placeholder="Search tasks..."
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
            />
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <SearchableSelect
              aria-label="Filter by status"
              className="w-auto min-w-[140px]"
              compact
              options={STATUS_FILTER_OPTIONS}
              value={status}
              onValueChange={setStatus}
            />
            <SearchableSelect
              aria-label="Filter by priority"
              className="w-auto min-w-[140px]"
              compact
              options={PRIORITY_FILTER_OPTIONS}
              value={priority}
              onValueChange={setPriority}
            />
            <div className="flex items-center rounded-control border border-input bg-surface p-1" role="group" aria-label="View mode">
              <ViewButton active={view === "kanban"} label="Board" icon={<Columns3 size={15} aria-hidden="true" />} onClick={() => setView("kanban")} />
              <ViewButton active={view === "list"} label="List" icon={<LayoutList size={15} aria-hidden="true" />} onClick={() => setView("list")} />
              <ViewButton active={view === "table"} label="Table" icon={<Table2 size={15} aria-hidden="true" />} onClick={() => setView("table")} />
              <ViewButton active={view === "timeline"} label="Timeline" icon={<CalendarDays size={15} aria-hidden="true" />} onClick={() => setView("timeline")} />
            </div>
            <button className="icon-button" onClick={() => void q.refetch()} aria-label="Refresh tasks">
              <RefreshCw size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        {q.isError ? (
          <div className="error-panel" role="alert">
            <h3>Couldn&apos;t load tasks</h3>
            <p>{q.error instanceof Error ? q.error.message : "Check your connection and try again."}</p>
            <button className="button-secondary" onClick={() => void q.refetch()}>Try again</button>
          </div>
        ) : q.isLoading ? (
          <div className="table-loading" aria-label="Loading tasks">
            {[0, 1, 2, 3, 4].map((index) => <span key={index} />)}
          </div>
        ) : rows.length === 0 ? (
          <div className="empty-panel">
            <span className="empty-symbol" aria-hidden="true">◌</span>
            <h3>No tasks found</h3>
            <p>Tasks will appear here when they are available.</p>
          </div>
        ) : view === "table" ? (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Task</th>
                  <th scope="col">Status</th>
                  <th scope="col">Priority</th>
                  <th scope="col">Due date</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((task, index) => (
                  <tr key={String(task["id"] ?? index)}>
                    <td className="font-semibold">{taskTitle(task)}</td>
                    <td>{pretty(task["status"])}</td>
                    <td>{pretty(task["priority"])}</td>
                    <td>{taskDate(task)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : view === "kanban" ? (
          <div className="kanban-board global-task-board">
            {STATUS_OPTIONS.map((stage) => {
              const stageTasks = rows.filter((task) => pretty(task["status"]).toLowerCase().replaceAll("_", " ") === stage.toLowerCase() || (stage === "Pending" && ["to do", "todo"].includes(pretty(task["status"]).toLowerCase())));
              return <section className="kanban-column" key={stage}><div className="kanban-heading"><span>{stage === "Pending" ? "To-do" : stage === "Completed" ? "Completed Tasks" : stage}</span><b>{stageTasks.length}</b></div>{stageTasks.length === 0 ? <div className="column-empty">No tasks in this stage</div> : stageTasks.map((task, index) => <article className="task-card" key={String(task["id"] ?? index)}><span className={`priority priority-${String(task["priority"] ?? "medium").toLowerCase()}`}>{pretty(task["priority"] ?? "Normal")}</span><h3>{taskTitle(task)}</h3><p>{pretty(task["description"])}</p><div className="task-card-foot"><small>{taskDate(task)}</small><span>{pretty(task["project_name"] ?? task["project"] ?? "Workspace")}</span></div></article>)}</section>;
            })}
          </div>
        ) : view === "timeline" ? (
          <div className="grid gap-4">
            {timeline.map(([date, tasks]) => (
              <section key={date}>
                <div className="mb-2 flex items-center gap-2">
                  <CalendarDays size={15} className="text-primary" aria-hidden="true" />
                  <h2 className="text-sm font-semibold text-foreground">{date}</h2>
                  <span className="text-xs text-muted-foreground">{tasks.length} {tasks.length === 1 ? "task" : "tasks"}</span>
                </div>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {tasks.map((task, index) => (
                    <article key={String(task["id"] ?? index)} className="rounded-card border border-border bg-surface p-3">
                      <h3 className="text-sm font-semibold text-foreground">{taskTitle(task)}</h3>
                      <p className="mt-1 text-xs text-muted-foreground">{pretty(task["status"])} · {pretty(task["priority"])}</p>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="compact-list">
            {rows.map((task, index) => (
              <article className="compact-row" key={String(task["id"] ?? index)}>
                <span aria-hidden="true">✓</span>
                <div>
                  <b>{taskTitle(task)}</b>
                  <small>{pretty(task["status"])} · {pretty(task["priority"])} · {taskDate(task)}</small>
                </div>
              </article>
            ))}
          </div>
        )}

        {totalPages > 1 ? (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <button
              className="button-secondary"
              disabled={page <= 1}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
            >
              Previous
            </button>
            <span className="text-xs text-muted-foreground">Page {page} of {totalPages}</span>
            <button
              className="button-secondary"
              disabled={page >= totalPages}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            >
              Next
            </button>
          </div>
        ) : null}
      </section>
    </>
  );
}

function ViewButton({
  active,
  label,
  icon,
  onClick,
}: {
  readonly active: boolean;
  readonly label: string;
  readonly icon: React.ReactNode;
  readonly onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`${label} view`}
      aria-pressed={active}
      onClick={onClick}
      className={`inline-flex h-8 items-center gap-1.5 rounded-control px-2.5 text-xs font-medium transition-colors ${
        active ? "bg-primary-muted text-primary" : "text-muted-foreground hover:bg-muted"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, RefreshCw, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeading } from "@/components/common/page-heading";
import { SearchableSelect, type SearchableSelectOption } from "@/components/ui/searchable-select";
import { permissions } from "@/lib/auth/permissions";
import { projectsService } from "@/lib/api/services/projects";
import { records, pretty } from "@/lib/api/services/workspace";
import { queryKeys } from "@/lib/api/queryKeys";
import { useAuth } from "@/lib/hooks/use-auth";
import { useDebounce } from "@/lib/hooks/use-debounce";

const STATUS_OPTIONS = ["Planning", "In Progress", "On Hold", "Completed", "Archived"] as const;
const PRIORITY_OPTIONS = ["Low", "Medium", "High", "Critical"] as const;
const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "oldest", label: "Oldest first" },
  { value: "name", label: "Name A–Z" },
] as const;
const STATUS_SELECT_OPTIONS: readonly SearchableSelectOption[] = STATUS_OPTIONS.map((option) => ({
  value: option,
  label: option,
}));
const PRIORITY_SELECT_OPTIONS: readonly SearchableSelectOption[] = PRIORITY_OPTIONS.map((option) => ({
  value: option,
  label: option,
}));
const STATUS_FILTER_OPTIONS: readonly SearchableSelectOption[] = [
  { value: "", label: "All statuses" },
  ...STATUS_SELECT_OPTIONS,
];
const PRIORITY_FILTER_OPTIONS: readonly SearchableSelectOption[] = [
  { value: "", label: "All priorities" },
  ...PRIORITY_SELECT_OPTIONS,
];
const SORT_SELECT_OPTIONS: readonly SearchableSelectOption[] = SORT_OPTIONS;
const PER_PAGE = 10;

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

function buildQuery(filters: {
  search: string;
  status: string;
  priority: string;
  sort: string;
  page: number;
}): string {
  const params = new URLSearchParams();
  params.set("page", String(filters.page));
  params.set("per_page", String(PER_PAGE));
  params.set("sort", filters.sort);
  if (filters.search !== "") params.set("search", filters.search);
  if (filters.status !== "") params.set("status", filters.status);
  if (filters.priority !== "") params.set("priority", filters.priority);
  return params.toString();
}

export function ProjectsList() {
  const [searchInput, setSearchInput] = useState("");
  const search = useDebounce(searchInput, 300);
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [sort, setSort] = useState<string>("newest");
  const [page, setPage] = useState(1);
  const [showCreate, setShowCreate] = useState(false);
  const { user } = useAuth();
  const qc = useQueryClient();

  const canCreate = permissions.can(user, "project:create");
  const canDelete = permissions.can(user, "project:manage");

  useEffect(() => {
    setPage(1);
  }, [search, status, priority, sort]);

  const query = useMemo(
    () => buildQuery({ search, status, priority, sort, page }),
    [search, status, priority, sort, page],
  );

  const q = useQuery({
    queryKey: queryKeys.projects.list({
      search,
      status,
      priority,
      sort,
      page: String(page),
    }),
    queryFn: () => projectsService.list(query),
  });

  const { rows, total, perPage } = readPage(q.data);
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  async function remove(id: unknown) {
    const name = pretty(rows.find((row) => row.id === id)?.name ?? "this project");
    if (!window.confirm(`Delete ${name}? This cannot be undone.`)) return;
    try {
      await projectsService.remove(String(id));
      toast.success("Project deleted");
      await qc.invalidateQueries({ queryKey: queryKeys.projects.all });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete project");
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE"
        title="Projects"
        description="Browse project timelines, teams, and priorities."
        action={
          canCreate ? (
            <button className="button-primary" onClick={() => setShowCreate(true)}>
              <Plus size={17} /> Add Project
            </button>
          ) : undefined
        }
      />

      {showCreate ? <CreateProjectDialog onClose={() => setShowCreate(false)} /> : null}

      <section className="panel">
        <div className="panel-toolbar">
          <label className="filter-search">
            <Search size={16} aria-hidden="true" />
            <input
              aria-label="Search projects"
              placeholder="Search projects..."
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
            <SearchableSelect
              aria-label="Sort projects"
              className="w-auto min-w-[140px]"
              compact
              options={SORT_SELECT_OPTIONS}
              value={sort}
              onValueChange={setSort}
            />
            <button className="icon-button" onClick={() => void q.refetch()} aria-label="Refresh projects">
              <RefreshCw size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        {q.isError ? (
          <div className="error-panel" role="alert">
            <h3>Couldn&apos;t load projects</h3>
            <p>{q.error instanceof Error ? q.error.message : "Check your connection and try again."}</p>
            <button className="button-secondary" onClick={() => void q.refetch()}>Try again</button>
          </div>
        ) : q.isLoading ? (
          <div className="table-loading" aria-label="Loading projects">
            {[0, 1, 2, 3, 4].map((index) => <span key={index} />)}
          </div>
        ) : rows.length === 0 ? (
          <div className="empty-panel">
            <span className="empty-symbol" aria-hidden="true">◌</span>
            <h3>No projects found</h3>
            <p>Projects will appear here when they are available.</p>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Project Name</th>
                  <th scope="col">Start Date</th>
                  <th scope="col">Deadline</th>
                  <th scope="col">Status</th>
                  <th scope="col">Files</th>
                  <th scope="col">Teams</th>
                  <th scope="col">Priority</th>
                  {canDelete ? <th scope="col">Actions</th> : null}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, index) => (
                  <tr key={String(row.id ?? index)}>
                    <td>
                      <Link
                        href={`/projects/${encodeURIComponent(String(row.id))}`}
                        className="font-semibold text-primary hover:underline"
                      >
                        {pretty(row.name)}
                      </Link>
                    </td>
                    <td>{pretty(row.start_date ?? row.startDate)}</td>
                    <td>{pretty(row.deadline ?? row.due_date)}</td>
                    <td><span className={`project-status status-${String(row.status ?? "").toLowerCase().replaceAll(" ", "-")}`}>{pretty(row.status)}</span></td>
                    <td>{Array.isArray(row.files) ? row.files.length : pretty(row.file_count ?? row.files_count ?? "—")}</td>
                    <td>{Array.isArray(row.teams) ? row.teams.length : pretty(row.team_count ?? "—")}</td>
                    <td><span className={`project-priority priority-${String(row.priority ?? "").toLowerCase()}`}>{pretty(row.priority)}</span></td>
                    {canDelete ? (
                      <td>
                        <button
                          className="icon-button"
                          aria-label={`Delete ${pretty(row.name)}`}
                          onClick={() => void remove(row.id)}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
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

function CreateProjectDialog({ onClose }: { readonly onClose: () => void }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [deadline, setDeadline] = useState("");
  const [priority, setPriority] = useState<string>("Medium");
  const [status, setStatus] = useState<string>("Planning");
  const [saving, setSaving] = useState(false);
  const qc = useQueryClient();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed === "" || priority === "" || status === "") return;
    setSaving(true);
    try {
      await projectsService.create({
        name: trimmed,
        description,
        start_date: startDate === "" ? undefined : startDate,
        deadline: deadline === "" ? undefined : deadline,
        priority,
        status,
        teams: [],
        members: [],
      });
      toast.success("Project created");
      onClose();
      await qc.invalidateQueries({ queryKey: queryKeys.projects.all });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create project");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <form className="modal-card" onSubmit={(event) => void submit(event)}>
        <h2>New project</h2>
        <label>
          Name
          <input value={name} onChange={(event) => setName(event.target.value)} required autoFocus />
        </label>
        <label>
          Description
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            rows={3}
            className="min-h-20 w-full rounded-control border border-input bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
          />
        </label>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label>
            Start date
            <input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} />
          </label>
          <label>
            Deadline
            <input type="date" value={deadline} onChange={(event) => setDeadline(event.target.value)} />
          </label>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <label>
            Priority
            <SearchableSelect
              aria-label="Priority"
              options={PRIORITY_SELECT_OPTIONS}
              value={priority}
              onValueChange={setPriority}
            />
          </label>
          <label>
            Status
            <SearchableSelect
              aria-label="Status"
              options={STATUS_SELECT_OPTIONS}
              value={status}
              onValueChange={setStatus}
            />
          </label>
        </div>
        <div className="modal-actions">
          <button type="button" className="button-quiet" onClick={onClose}>Cancel</button>
          <button type="submit" className="button-primary" disabled={saving}>
            {saving ? "Creating..." : "Create project"}
          </button>
        </div>
      </form>
    </div>
  );
}

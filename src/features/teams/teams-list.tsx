"use client";

import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, RefreshCw, Search, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { PageHeading } from "@/components/common/page-heading";
import { RoleGuard } from "@/components/common/role-guard";
import { permissions } from "@/lib/auth/permissions";
import { request } from "@/lib/api/client";
import { teamsService } from "@/lib/api/services/teams";
import { records, pretty } from "@/lib/api/services/workspace";
import { queryKeys } from "@/lib/api/queryKeys";
import { useAuth } from "@/lib/hooks/use-auth";
import { useDebounce } from "@/lib/hooks/use-debounce";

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

function memberCount(team: Record<string, unknown>): number {
  const members = team["members"] ?? team["member_ids"] ?? team["memberIds"];
  return Array.isArray(members) ? members.length : 0;
}

function roleSummary(team: Record<string, unknown>): string {
  const members = team["members"];
  if (!Array.isArray(members)) return "—";
  const roles = members
    .filter((member): member is Record<string, unknown> => member !== null && typeof member === "object")
    .map((member) => pretty(member["role_in_team"] ?? member["role"]))
    .filter((role) => role !== "—");
  return roles.length === 0 ? "—" : [...new Set(roles)].join(", ");
}

export function TeamsList() {
  const [searchInput, setSearchInput] = useState("");
  const search = useDebounce(searchInput, 300);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Record<string, unknown> | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const { user } = useAuth();
  const qc = useQueryClient();

  const canManage = permissions.can(user, "team:manage");

  const query = useMemo(() => {
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("per_page", String(PER_PAGE));
    if (search !== "") params.set("search", search);
    return params.toString();
  }, [search, page]);

  const q = useQuery({
    queryKey: queryKeys.teams.list(),
    queryFn: () => teamsService.list(query),
  });

  const { rows, total, perPage } = readPage(q.data);
  const totalPages = Math.max(1, Math.ceil(total / perPage));

  async function remove(id: unknown) {
    const name = pretty(rows.find((row) => row.id === id)?.name ?? "this team");
    if (!window.confirm(`Delete ${name}? This cannot be undone.`)) return;
    try {
      await request(`/teams/${encodeURIComponent(String(id))}`, { method: "DELETE" });
      toast.success("Team deleted");
      await qc.invalidateQueries({ queryKey: queryKeys.teams.all });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not delete team");
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="WORKSPACE"
        title="Teams"
        description="The people and groups moving your work forward."
        action={
          <RoleGuard allow={["Administrator", "Project Manager", "Team Member"]}>
            {canManage ? (
              <button className="button-primary" onClick={() => setShowCreate(true)}>
                <Plus size={17} /> New Team
              </button>
            ) : null}
          </RoleGuard>
        }
      />

      {showCreate ? (
        <TeamForm mode="create" onClose={() => setShowCreate(false)} />
      ) : editing !== null ? (
        <TeamForm mode="edit" team={editing} onClose={() => setEditing(null)} />
      ) : null}

      <section className="panel">
        <div className="panel-toolbar">
          <label className="filter-search">
            <Search size={16} aria-hidden="true" />
            <input
              aria-label="Search teams"
              placeholder="Search teams..."
              value={searchInput}
              onChange={(event) => {
                setSearchInput(event.target.value);
                setPage(1);
              }}
            />
          </label>
          <button className="icon-button" onClick={() => void q.refetch()} aria-label="Refresh teams">
            <RefreshCw size={16} aria-hidden="true" />
          </button>
        </div>

        {q.isError ? (
          <div className="error-panel" role="alert">
            <h3>Couldn&apos;t load teams</h3>
            <p>{q.error instanceof Error ? q.error.message : "Check your connection and try again."}</p>
            <button className="button-secondary" onClick={() => void q.refetch()}>Try again</button>
          </div>
        ) : q.isLoading ? (
          <div className="table-loading" aria-label="Loading teams">
            {[0, 1, 2, 3, 4].map((index) => <span key={index} />)}
          </div>
        ) : rows.length === 0 ? (
          <div className="empty-panel">
            <span className="empty-symbol" aria-hidden="true">◌</span>
            <h3>No teams found</h3>
            <p>Teams will appear here when they are available.</p>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Name</th>
                  <th scope="col">Description</th>
                  <th scope="col">Members</th>
                  <th scope="col">Roles</th>
                  {canManage ? <th scope="col">Actions</th> : null}
                </tr>
              </thead>
              <tbody>
                {rows.map((team, index) => (
                  <tr key={String(team["id"] ?? index)}>
                    <td className="font-semibold">{pretty(team["name"])}</td>
                    <td>{pretty(team["description"])}</td>
                    <td>
                      <span className="inline-flex items-center gap-1">
                        <Users size={14} aria-hidden="true" /> {memberCount(team)}
                      </span>
                    </td>
                    <td>{roleSummary(team)}</td>
                    {canManage ? (
                      <td>
                        <div className="flex items-center gap-1">
                          <button
                            className="icon-button"
                            aria-label={`Edit ${pretty(team["name"])}`}
                            onClick={() => setEditing(team)}
                          >
                            <Pencil size={15} aria-hidden="true" />
                          </button>
                          <button
                            className="icon-button"
                            aria-label={`Delete ${pretty(team["name"])}`}
                            onClick={() => void remove(team["id"])}
                          >
                            <Trash2 size={15} aria-hidden="true" />
                          </button>
                        </div>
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

function TeamForm({
  mode,
  team,
  onClose,
}: {
  readonly mode: "create" | "edit";
  readonly team?: Record<string, unknown>;
  readonly onClose: () => void;
}) {
  const [name, setName] = useState(() => (mode === "edit" ? String(team?.["name"] ?? "") : ""));
  const [description, setDescription] = useState(() => (mode === "edit" ? String(team?.["description"] ?? "") : ""));
  const [saving, setSaving] = useState(false);
  const qc = useQueryClient();

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed === "") return;
    setSaving(true);
    try {
      if (mode === "create") {
        await teamsService.create({ name: trimmed, description, members: [] });
        toast.success("Team created");
      } else {
        await request(`/teams/${encodeURIComponent(String(team?.["id"] ?? ""))}`, {
          method: "PUT",
          body: { name: trimmed, description },
        });
        toast.success("Team updated");
      }
      onClose();
      await qc.invalidateQueries({ queryKey: queryKeys.teams.all });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save team");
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
        <h2>{mode === "create" ? "New team" : "Edit team"}</h2>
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
        <div className="modal-actions">
          <button type="button" className="button-quiet" onClick={onClose}>Cancel</button>
          <button type="submit" className="button-primary" disabled={saving}>
            {saving ? "Saving..." : mode === "create" ? "Create team" : "Save changes"}
          </button>
        </div>
      </form>
    </div>
  );
}

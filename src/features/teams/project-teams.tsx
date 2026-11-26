"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, RefreshCw, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { PageHeading } from "@/components/common/page-heading";
import { RoleGuard } from "@/components/common/role-guard";
import { permissions } from "@/lib/auth/permissions";
import { teamsService } from "@/lib/api/services/teams";
import { records, pretty } from "@/lib/api/services/workspace";
import { queryKeys } from "@/lib/api/queryKeys";
import { useAuth } from "@/lib/hooks/use-auth";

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

export function ProjectTeams() {
  const { id } = useParams<{ id: string }>();
  const projectId = decodeURIComponent(id);
  const [showAssign, setShowAssign] = useState(false);
  const { user } = useAuth();
  const qc = useQueryClient();

  const canManage = permissions.can(user, "team:manage");

  const assignedQuery = useQuery({
    queryKey: [...queryKeys.teams.all, "project", projectId] as const,
    queryFn: () => teamsService.projectTeams(projectId),
  });

  const allQuery = useQuery({
    queryKey: queryKeys.teams.list(),
    queryFn: () => teamsService.list("per_page=100"),
    enabled: showAssign,
  });

  const assigned = useMemo(() => records(assignedQuery.data), [assignedQuery.data]);
  const allTeams = useMemo(() => records(allQuery.data), [allQuery.data]);
  const assignedIds = new Set(assigned.map((team) => String(team["id"])));
  const available = allTeams.filter((team) => !assignedIds.has(String(team["id"])));

  async function assign(teamId: unknown) {
    try {
      await teamsService.assign(projectId, String(teamId));
      toast.success("Team assigned to project");
      setShowAssign(false);
      await qc.invalidateQueries({ queryKey: queryKeys.teams.all });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not assign team");
    }
  }

  async function unassign(teamId: unknown) {
    const name = pretty(assigned.find((team) => team["id"] === teamId)?.name ?? "this team");
    if (!window.confirm(`Remove ${name} from this project?`)) return;
    try {
      await teamsService.remove(projectId, String(teamId));
      toast.success("Team removed from project");
      await qc.invalidateQueries({ queryKey: queryKeys.teams.all });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not remove team");
    }
  }

  return (
    <>
      <PageHeading
        eyebrow="PROJECT WORKSPACE"
        title="Project Teams"
        description="Teams assigned to this project and the roles they play."
        action={
          <RoleGuard allow={["Administrator", "Project Manager", "Team Member"]}>
            {canManage ? (
              <button className="button-primary" onClick={() => setShowAssign((current) => !current)}>
                <Plus size={17} /> Assign Team
              </button>
            ) : null}
          </RoleGuard>
        }
      />

      {showAssign && canManage ? (
        <section className="panel">
          <div className="section-heading">
            <div>
              <h2>Available teams</h2>
              <p>Select a team to assign it to this project.</p>
            </div>
          </div>
          {allQuery.isLoading ? (
            <div className="table-loading" aria-label="Loading teams"><span /><span /><span /></div>
          ) : allQuery.isError ? (
            <div className="error-panel" role="alert">
              <p>{allQuery.error instanceof Error ? allQuery.error.message : "Could not load teams."}</p>
              <button className="button-secondary" onClick={() => void allQuery.refetch()}>Try again</button>
            </div>
          ) : available.length === 0 ? (
            <div className="empty-panel"><h3>No teams available</h3><p>All teams are already assigned.</p></div>
          ) : (
            <div className="compact-list">
              {available.map((team, index) => (
                <div className="compact-row" key={String(team["id"] ?? index)}>
                  <span aria-hidden="true"><Users size={15} /></span>
                  <div>
                    <b>{pretty(team["name"])}</b>
                    <small>{memberCount(team)} members · {roleSummary(team)}</small>
                  </div>
                  <button className="button-secondary" onClick={() => void assign(team["id"])}>Assign</button>
                </div>
              ))}
            </div>
          )}
        </section>
      ) : null}

      <section className="panel">
        <div className="panel-toolbar">
          <div className="section-heading !mb-0">
            <div>
              <h2>Assigned teams</h2>
              <p>{assigned.length} {assigned.length === 1 ? "team" : "teams"} on this project.</p>
            </div>
          </div>
          <button className="icon-button" onClick={() => void assignedQuery.refetch()} aria-label="Refresh project teams">
            <RefreshCw size={16} aria-hidden="true" />
          </button>
        </div>

        {assignedQuery.isError ? (
          <div className="error-panel" role="alert">
            <h3>Couldn&apos;t load project teams</h3>
            <p>{assignedQuery.error instanceof Error ? assignedQuery.error.message : "Check your connection and try again."}</p>
            <button className="button-secondary" onClick={() => void assignedQuery.refetch()}>Try again</button>
          </div>
        ) : assignedQuery.isLoading ? (
          <div className="table-loading" aria-label="Loading project teams"><span /><span /><span /></div>
        ) : assigned.length === 0 ? (
          <div className="empty-panel">
            <span className="empty-symbol" aria-hidden="true">◌</span>
            <h3>No teams assigned</h3>
            <p>Assign a team to start collaborating on this project.</p>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Team</th>
                  <th scope="col">Description</th>
                  <th scope="col">Members</th>
                  <th scope="col">Roles</th>
                  {canManage ? <th scope="col">Actions</th> : null}
                </tr>
              </thead>
              <tbody>
                {assigned.map((team, index) => (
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
                        <button
                          className="icon-button"
                          aria-label={`Remove ${pretty(team["name"])} from project`}
                          onClick={() => void unassign(team["id"])}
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
      </section>
    </>
  );
}

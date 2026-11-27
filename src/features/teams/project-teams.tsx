"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, RefreshCw, Trash2, Users } from "lucide-react";
import { toast } from "sonner";
import { RoleGuard } from "@/components/common/role-guard";
import { permissions } from "@/lib/auth/permissions";
import { teamsService } from "@/lib/api/services/teams";
import { records, pretty } from "@/lib/api/services/workspace";
import { queryKeys } from "@/lib/api/queryKeys";
import { useAuth } from "@/lib/hooks/use-auth";
import { normalizeTeamDetail } from "./team-detail-data";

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
  const [selectedTeamId, setSelectedTeamId] = useState<string | null>(null);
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

  const detailQuery = useQuery({
    queryKey: [...queryKeys.teams.all, "detail", selectedTeamId] as const,
    queryFn: () => teamsService.get(selectedTeamId ?? ""),
    enabled: selectedTeamId !== null,
  });

  const assigned = useMemo(() => records(assignedQuery.data), [assignedQuery.data]);
  const allTeams = useMemo(() => records(allQuery.data), [allQuery.data]);
  const assignedIds = new Set(assigned.map((team) => String(team["id"])));
  const available = allTeams.filter((team) => !assignedIds.has(String(team["id"])));
  const detail = normalizeTeamDetail(detailQuery.data);
  const detailTeam = detail.team;
  const teamMembers = detail.members;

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
      <div className="project-section-actions">
        <h1>Teams</h1>
        <RoleGuard allow={["Administrator", "Project Manager", "Team Member"]}>
          {canManage ? <button className="button-primary" onClick={() => setShowAssign((current) => !current)}><Plus size={17} /> Assign Team</button> : null}
        </RoleGuard>
      </div>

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
          <div className="project-team-grid">
            {assigned.map((team, index) => (
              <article className="project-team-card" key={String(team["id"] ?? index)}>
                <header><div className="grid gap-1"><Link className="team-card-open" href={`/projects/${encodeURIComponent(projectId)}/teams/${encodeURIComponent(String(team["id"]))}`} aria-label={`View details for ${pretty(team["name"])}`}><h3>{pretty(team["name"])}</h3><span>View details ↗</span></Link><button className="team-card-open" onClick={() => setSelectedTeamId(String(team["id"]))} aria-label={`View ${pretty(team["name"])} team members`}><span>View members ↗</span></button></div><span>{pretty(team["progress"] ?? "—")} {typeof team["progress"] === "number" ? "% Completed" : ""}</span></header>
                <p>{pretty(team["description"])}</p>
                <div className="project-team-card-meta"><span>Name</span><span>Members</span></div>
                {Array.isArray(team["members"]) && team["members"].length ? <div className="project-team-member-list">{teamMembersFrom(team).slice(0, 4).map((member, memberIndex) => <div key={String(member.id ?? memberIndex)}><span className="team-member-avatar">{String(member.name ?? member.full_name ?? "?").slice(0, 1).toUpperCase()}</span><span><b>{pretty(member.name ?? member.full_name ?? member.email)}</b><small>{pretty(member.role_in_team ?? member.role ?? member.job_title)}</small></span><small>{pretty(member.tasks_count ?? member.tasks ?? "")}</small></div>)}</div> : <div className="project-team-card-count"><Users size={14} /> {memberCount(team)} members <span>{roleSummary(team)}</span></div>}
                {canManage ? <button className="icon-button" aria-label={`Remove ${pretty(team["name"])} from project`} onClick={() => void unassign(team["id"])}><Trash2 size={15} /></button> : null}
              </article>
            ))}
          </div>
        )}
      </section>
      {selectedTeamId !== null ? <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedTeamId(null); }}><section className="modal-card team-detail-modal" aria-labelledby="team-detail-heading"><div className="section-heading"><div><span className="eyebrow">TEAM DIRECTORY</span><h2 id="team-detail-heading">{pretty(detailTeam.name ?? assigned.find((team) => String(team.id) === selectedTeamId)?.name ?? "Team members")}</h2><p>{pretty(detailTeam.description)}</p></div><button className="button-quiet" onClick={() => setSelectedTeamId(null)} aria-label="Close team details">×</button></div>{detailQuery.isLoading ? <div className="table-loading"><span /><span /><span /></div> : detailQuery.isError ? <div className="error-panel"><p>Team member details could not be loaded.</p><button className="button-secondary" onClick={() => void detailQuery.refetch()}>Try again</button></div> : teamMembers.length ? <div className="team-directory-list">{teamMembers.map((member, index) => <article key={String(member.id ?? index)}><span className="team-member-avatar">{String(member.name ?? member.full_name ?? "?").slice(0, 1).toUpperCase()}</span><div><b>{pretty(member.name ?? member.full_name ?? member.email)}</b><small>{pretty(member.email)}</small></div><span className="team-role-pill">{pretty(member.role_in_team ?? member.role ?? member.job_title)}</span><small>{pretty(member.tasks_count ?? member.tasks ?? "")}</small></article>)}</div> : <div className="empty-panel"><h3>No member details returned</h3><p>The team is assigned, but the API response did not include its member list.</p></div>}<div className="team-projects-note"><b>Assigned projects</b><span>{Array.isArray(detailTeam.projects) ? detailTeam.projects.map((project) => pretty(typeof project === "object" && project ? (project as Record<string, unknown>).name : project)).join(", ") : "Project details are included when available from the team API."}</span></div></section></div> : null}
    </>
  );
}

function teamMembersFrom(team: Record<string, unknown>): Record<string, unknown>[] {
  return Array.isArray(team.members) ? team.members.filter((member): member is Record<string, unknown> => !!member && typeof member === "object") : [];
}

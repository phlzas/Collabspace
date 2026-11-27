"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";
import { teamsService } from "@/lib/api/services/teams";
import { pretty } from "@/lib/api/services/workspace";
import { queryKeys } from "@/lib/api/queryKeys";
import { normalizeTeamDetail, teamProjectNames } from "./team-detail-data";

export function TeamDetail() {
  const { id, teamId } = useParams<{ id: string; teamId: string }>();
  const projectId = decodeURIComponent(id);
  const detailId = decodeURIComponent(teamId);
  const backHref = `/projects/${encodeURIComponent(projectId)}/teams`;

  const query = useQuery({
    queryKey: queryKeys.teams.detail(detailId),
    queryFn: () => teamsService.get(detailId),
  });

  const { team, members } = normalizeTeamDetail(query.data);
  const name = pretty(team.name ?? detailId);
  const projects = teamProjectNames(team);

  return (
    <>
      <div className="project-section-actions">
        <div>
          <span className="eyebrow">TEAM DIRECTORY</span>
          <h1>{name}</h1>
        </div>
        <Link className="button-secondary" href={backHref}>Back to teams</Link>
      </div>

      <section className="panel">
        <div className="section-heading">
          <div>
            <h2>Team details</h2>
            <p>{query.isLoading ? "Loading team details..." : pretty(team.description)}</p>
          </div>
          <button className="icon-button" onClick={() => void query.refetch()} aria-label="Refresh team details">
            <RefreshCw size={16} aria-hidden="true" />
          </button>
        </div>

        {query.isError ? (
          <div className="error-panel" role="alert">
            <h3>Couldn&apos;t load team details</h3>
            <p>{query.error instanceof Error ? query.error.message : "Check your connection and try again."}</p>
            <button className="button-secondary" onClick={() => void query.refetch()}>Try again</button>
          </div>
        ) : query.isLoading ? (
          <div className="table-loading" aria-label="Loading team details"><span /><span /><span /></div>
        ) : (
          <>
            <div className="section-heading">
              <div>
                <h2>Members</h2>
                <p>{members.length} {members.length === 1 ? "member" : "members"} in this team.</p>
              </div>
            </div>
            {members.length ? (
              <div className="team-directory-list">
                {members.map((member, index) => (
                  <article key={String(member.id ?? member.email ?? index)}>
                    <span className="team-member-avatar">{String(member.name ?? member.full_name ?? "?").slice(0, 1).toUpperCase()}</span>
                    <div>
                      <b>{pretty(member.name ?? member.full_name ?? member.email)}</b>
                      <small>{pretty(member.email)}</small>
                    </div>
                    <span className="team-role-pill">{pretty(member.role_in_team ?? member.role ?? member.job_title)}</span>
                    <small>{pretty(member.tasks_count ?? member.tasks ?? "")}</small>
                  </article>
                ))}
              </div>
            ) : (
              <div className="empty-panel">
                <span className="empty-symbol" aria-hidden="true">◌</span>
                <h3>No member details returned</h3>
                <p>The team is assigned, but the API response did not include its member list.</p>
              </div>
            )}
            <div className="team-projects-note">
              <b>Assigned projects</b>
              <span>{projects.length ? projects.join(", ") : "Project details are included when available from the team API."}</span>
            </div>
          </>
        )}
      </section>
    </>
  );
}

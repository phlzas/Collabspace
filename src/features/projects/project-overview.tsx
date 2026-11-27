"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays, Users } from "lucide-react";
import { RecordsTable } from "@/components/common/records-table";
import { teamsService } from "@/lib/api/services/teams";
import { pretty, records, workspaceApi } from "@/lib/api/services/workspace";
import { queryKeys } from "@/lib/api/queryKeys";

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function ProjectOverview() {
  const { id } = useParams<{ id: string }>();
  const projectId = decodeURIComponent(id);

  const projectQuery = useQuery({
    queryKey: queryKeys.projects.detail(projectId),
    queryFn: () => workspaceApi.project(projectId),
  });

  const teamsQuery = useQuery({
    queryKey: [...queryKeys.teams.all, "project", projectId] as const,
    queryFn: () => teamsService.projectTeams(projectId),
  });

  const payload = asRecord(projectQuery.data);
  const project = asRecord(payload["project"] ?? payload["data"] ?? projectQuery.data);
  const members = records(payload["members"] ?? payload["team_members"] ?? project["members"]);
  const teams = records(teamsQuery.data);

  const description = pretty(project["description"]);
  const status = pretty(project["status"] ?? "Active");
  const timeline = pretty(project["due_date"] ?? project["deadline"] ?? project["end_date"] ?? "No deadline");
  const teamCount = members.length || teams.length || (typeof project["team_count"] === "number" ? project["team_count"] : "—");

  return (
    <>
      <div className="project-section-actions"><div><span className="eyebrow">PROJECT OVERVIEW</span><h1>Overview</h1></div><Link className="button-secondary" href="/projects"><ArrowLeft size={16} aria-hidden="true" /> All projects</Link></div>

      {projectQuery.isError ? (
        <div className="error-panel" role="alert">
          <h3>Unable to load project details</h3>
          <p>{projectQuery.error instanceof Error ? projectQuery.error.message : "Please try again."}</p>
          <button className="button-secondary" onClick={() => void projectQuery.refetch()}>Try again</button>
        </div>
      ) : null}

      <div className="project-overview-grid">
      <section className="panel project-description-panel"><h2>Description</h2><p>{description === "—" ? "This project brings the team together to plan work, track progress, and share updates." : description}</p></section>
      <section className="panel project-progress-panel"><h2>Project Progress</h2><div className="project-progress-gauge"><strong>{progressValue(project)}%</strong><span>Project Completed</span></div><div className="project-progress-legend"><span>Pending tasks <b>{pretty(project["pending_tasks"] ?? project["pending_count"] ?? "—")}</b></span><span>In progress <b>{pretty(project["in_progress_tasks"] ?? "—")}</b></span><span>Completed <b>{pretty(project["completed_tasks"] ?? "—")}</b></span></div></section>
      <div className="detail-stats project-detail-stats">
        <article className="panel">
          <span className="eyebrow">STATUS</span>
          <h3>{status}</h3>
          <small>Project health</small>
        </article>
        <article className="panel">
          <span className="eyebrow">TIMELINE</span>
          <h3>{timeline}</h3>
          <small><CalendarDays size={14} aria-hidden="true" /> Due date</small>
        </article>
        <article className="panel">
          <span className="eyebrow">TEAM</span>
          <h3>{String(teamCount)}</h3>
          <small><Users size={14} aria-hidden="true" /> Contributors</small>
        </article>
      </div>

      <section className="panel project-overview-team">
        <div className="section-heading">
          <div>
            <h2>Project team</h2>
            <p>People and teams collaborating on this project.</p>
          </div>
          <Link href={`/projects/${encodeURIComponent(projectId)}/teams`} className="text-xs font-semibold text-primary hover:underline">
            Manage teams
          </Link>
        </div>
        {teamsQuery.isError ? (
          <div className="error-panel" role="alert">
            <p>Team information could not be loaded.</p>
            <button className="button-secondary" onClick={() => void teamsQuery.refetch()}>Try again</button>
          </div>
        ) : (
          <RecordsTable rows={members.length > 0 ? members : teams} loading={teamsQuery.isLoading} />
        )}
      </section>
      </div>
    </>
  );
}

function progressValue(project: Record<string, unknown>): number {
  const raw = Number(project["progress"] ?? project["completion"] ?? project["completion_rate"] ?? 0);
  return Number.isFinite(raw) ? Math.max(0, Math.min(100, raw)) : 0;
}

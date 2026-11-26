"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CalendarDays, Users } from "lucide-react";
import { PageHeading } from "@/components/common/page-heading";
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

  const name = pretty(project["name"] ?? `Project ${projectId}`);
  const description = pretty(project["description"]);
  const status = pretty(project["status"] ?? "Active");
  const timeline = pretty(project["due_date"] ?? project["deadline"] ?? project["end_date"] ?? "No deadline");
  const teamCount = members.length || teams.length || (typeof project["team_count"] === "number" ? project["team_count"] : "—");

  return (
    <>
      <PageHeading
        eyebrow="PROJECT OVERVIEW"
        title={name}
        {...(description === "—" ? {} : { description })}
        action={
          <Link className="button-secondary" href="/projects">
            <ArrowLeft size={16} aria-hidden="true" /> All projects
          </Link>
        }
      />

      {projectQuery.isError ? (
        <div className="error-panel" role="alert">
          <h3>Unable to load project details</h3>
          <p>{projectQuery.error instanceof Error ? projectQuery.error.message : "Please try again."}</p>
          <button className="button-secondary" onClick={() => void projectQuery.refetch()}>Try again</button>
        </div>
      ) : null}

      <div className="detail-stats">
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

      <section className="panel">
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
    </>
  );
}

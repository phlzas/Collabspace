import type { ReactNode } from "react";
import Link from "next/link";
import {
  ArrowDownToLine, ArrowUpRight, CalendarDays, Check, CircleDashed, Clock3, FileText, FolderKanban,
} from "lucide-react";
import { pretty } from "@/lib/api/services/workspace";
import { initials, label, percent, personName, value, type Row } from "./dashboard-data";

function EmptyRows({ children }: { readonly children: ReactNode }) {
  return <div className="dashboard-empty">{children}</div>;
}

export function ProjectsPanel({ projects }: { readonly projects: readonly Row[] }) {
  return (
    <section className="panel dashboard-project-panel">
      <div className="section-heading">
        <div><h2>Active Projects</h2><p>Work happening now</p></div>
        <Link href="/projects">View All <ArrowUpRight size={14} aria-hidden="true" /></Link>
      </div>
      {projects.length > 0 ? (
        <div className="dashboard-project-list">
          {projects.slice(0, 3).map((project, index) => {
            const progress = percent(value(project, "progress", "completion_rate"));
            const complete = value(project, "tasks_completed", "completed_tasks");
            const total = value(project, "tasks_total", "total_tasks", "task_count", "tasks_count");
            const id = String(value(project, "id") ?? index);
            return (
              <Link className="dashboard-project-row" href={`/projects/${id}`} key={id}>
                <span className={`project-tile project-tile-${index % 3}`}>
                  <FolderKanban size={15} aria-hidden="true" />
                </span>
                <span className="dashboard-project-body">
                  <b>{label(project, "name", "title")}</b>
                  <i><em style={{ width: `${progress}%` }} /></i>
                  <small>
                    {pretty(complete ?? total)}
                    {complete !== undefined && total !== undefined ? ` / ${pretty(total)}` : ""} tasks
                  </small>
                </span>
              </Link>
            );
          })}
        </div>
      ) : <EmptyRows>Your active projects will appear here.</EmptyRows>}
    </section>
  );
}

export function FilesPanel({ files }: { readonly files: readonly Row[] }) {
  return (
    <section className="panel dashboard-files-panel">
      <div className="section-heading">
        <div><h2>Recent Files</h2><p>Latest team documents</p></div>
        <Link href="/files">View All <ArrowUpRight size={14} aria-hidden="true" /></Link>
      </div>
      {files.length > 0 ? (
        <div className="dashboard-file-list">
          {files.slice(0, 3).map((file, index) => {
            const download = value(file, "download_url", "url", "path");
            const key = String(value(file, "id") ?? index);
            const content = (
              <>
                <span className={`dashboard-file-icon file-tone-${index % 3}`}>
                  <FileText size={16} aria-hidden="true" />
                </span>
                <span className="dashboard-file-body">
                  <b>{label(file, "name", "filename", "title")}</b>
                  <small>
                    {personName(value(file, "owner_name", "uploaded_by", "author"))}
                    {" · "}
                    {label(file, "updated_at", "created_at", "time")}
                  </small>
                </span>
                <ArrowDownToLine size={15} className="dashboard-file-download" aria-hidden="true" />
              </>
            );
            return download !== undefined ? (
              <a className="dashboard-file-row" href={String(download)} key={key} download>{content}</a>
            ) : (
              <Link className="dashboard-file-row" href="/files" key={key}>{content}</Link>
            );
          })}
        </div>
      ) : <EmptyRows>Recent project files will appear here.</EmptyRows>}
    </section>
  );
}

export function TasksPanel({ tasks }: { readonly tasks: readonly Row[] }) {
  return (
    <section className="panel dashboard-tasks-panel">
      <div className="section-heading">
        <div><h2>Tasks</h2><p>Your next steps</p></div>
        <Link href="/tasks">View All <ArrowUpRight size={14} aria-hidden="true" /></Link>
      </div>
      {tasks.length > 0 ? (
        <div className="dashboard-task-list">
          {tasks.slice(0, 4).map((task, index) => {
            const status = String(value(task, "status", "priority") ?? "To do").replaceAll("_", " ");
            return (
              <div className="dashboard-task-row" key={String(value(task, "id") ?? index)}>
                <span className={`task-status task-status-${index % 3}`}>
                  <CircleDashed size={15} aria-hidden="true" />
                </span>
                <span className="dashboard-task-copy">
                  <b>{label(task, "title", "name")}</b>
                  <small>{label(task, "due_date", "deadline", "due_at")}</small>
                </span>
                <span className={`task-tag task-tag-${index % 3}`}>{status}</span>
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyRows><Check size={15} aria-hidden="true" /> Nothing needs your attention right now.</EmptyRows>
      )}
    </section>
  );
}

export function TeamsPanel({ teams }: { readonly teams: readonly Row[] }) {
  return (
    <section className="panel dashboard-teams-panel">
      <div className="section-heading">
        <div><h2>Teams</h2><p>Team progress</p></div>
        <Link href="/teams">View All <ArrowUpRight size={14} aria-hidden="true" /></Link>
      </div>
      {teams.length > 0 ? (
        <div className="dashboard-team-list">
          {teams.slice(0, 4).map((team, index) => {
            const rawProgress = value(team, "progress", "completion_rate");
            const progress = percent(rawProgress);
            const name = value(team, "name", "full_name", "user_name");
            const details = rawProgress !== undefined
              ? `${label(team, "completed_tasks", "tasks_completed", "done_count")} / ${label(team, "total_tasks", "tasks_count", "task_count")} tasks`
              : `${pretty(value(team, "members_count", "member_count", "members"))} members · ${pretty(value(team, "projects_count", "project_count"))} projects`;
            return (
              <div className="dashboard-team-row" key={String(value(team, "id") ?? index)}>
                <span className={`dashboard-avatar avatar-${index % 4}`}>{initials(name)}</span>
                <span className="dashboard-team-body">
                  <b>{pretty(name)}</b>
                  <small>{details}</small>
                  {rawProgress !== undefined && <i><em style={{ width: `${progress}%` }} /></i>}
                </span>
              </div>
            );
          })}
        </div>
      ) : <EmptyRows>Team updates will appear here.</EmptyRows>}
    </section>
  );
}

export function MeetingsPanel({ meetings }: { readonly meetings: readonly Row[] }) {
  return (
    <section className="panel dashboard-meetings-panel">
      <div className="section-heading">
        <div><h2>Upcoming meetings</h2><p>Time to collaborate</p></div>
        <Link href="/meetings">View All <ArrowUpRight size={14} aria-hidden="true" /></Link>
      </div>
      {meetings.length > 0 ? (
        <div className="dashboard-meeting-list">
          {meetings.slice(0, 3).map((meeting, index) => {
            const when = [value(meeting, "date", "starts_at", "scheduled_at"), value(meeting, "start_time")]
              .filter((item) => item !== undefined && item !== null && item !== "")
              .map(pretty)
              .join(" · ");
            return (
              <Link className="dashboard-meeting-row" href="/meetings" key={String(value(meeting, "id") ?? index)}>
                <span className="meeting-date-tile"><CalendarDays size={16} aria-hidden="true" /></span>
                <span className="dashboard-meeting-copy">
                  <b>{label(meeting, "title", "name")}</b>
                  <small><Clock3 size={11} aria-hidden="true" />{when || "Scheduled"}</small>
                </span>
              </Link>
            );
          })}
        </div>
      ) : <EmptyRows>No upcoming meetings scheduled.</EmptyRows>}
    </section>
  );
}

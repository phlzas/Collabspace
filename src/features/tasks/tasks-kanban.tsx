"use client";

import { useMemo } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageHeading } from "@/components/common/page-heading";
import { tasksService } from "@/lib/api/services/tasks";
import { records, pretty } from "@/lib/api/services/workspace";
import { queryKeys } from "@/lib/api/queryKeys";

/**
 * The visible label IS the value sent to the API. There is no separate key,
 * so a card labelled "In Progress" always PATCHes `status: "In Progress"`.
 */
const COLUMNS = [
  { status: "Pending", label: "Pending" },
  { status: "In Progress", label: "In Progress" },
  { status: "In Review", label: "In Review" },
  { status: "Completed", label: "Completed" },
] as const;

type Status = (typeof COLUMNS)[number]["status"];

const STATUS_ALIASES: Readonly<Record<string, Status>> = {
  "todo": "Pending",
  "to do": "Pending",
  "pending": "Pending",
  "in progress": "In Progress",
  "in review": "In Review",
  "review": "In Review",
  "completed": "Completed",
  "done": "Completed",
  "blocked": "In Progress",
};

function normalizeStatus(value: unknown): Status {
  const raw = String(value ?? "").trim().toLowerCase().replaceAll("_", " ").replaceAll("-", " ");
  return STATUS_ALIASES[raw] ?? "Pending";
}

function patchStatus(data: unknown, id: string, status: Status): unknown {
  if (Array.isArray(data)) {
    return data.map((item) => {
      if (item !== null && typeof item === "object" && String((item as Record<string, unknown>)["id"]) === id) {
        return { ...(item as Record<string, unknown>), status };
      }
      return item;
    });
  }
  if (data !== null && typeof data === "object") {
    const result: Record<string, unknown> = { ...(data as Record<string, unknown>) };
    for (const key of Object.keys(result)) {
      const value = result[key];
      if (Array.isArray(value) || (value !== null && typeof value === "object")) {
        result[key] = patchStatus(value, id, status);
      }
    }
    return result;
  }
  return data;
}

export function TasksKanban() {
  const { id } = useParams<{ id: string }>();
  const projectId = decodeURIComponent(id);
  const qc = useQueryClient();
  const queryKey = [...queryKeys.tasks.all, "kanban", projectId] as const;

  const q = useQuery({
    queryKey,
    queryFn: () => tasksService.kanban(projectId),
  });

  const rows = useMemo(() => records(q.data), [q.data]);

  const mutation = useMutation({
    mutationFn: ({ taskId, status }: { taskId: string; status: Status }) =>
      tasksService.updateStatus(taskId, status),
    onMutate: async ({ taskId, status }) => {
      await qc.cancelQueries({ queryKey });
      const previous = qc.getQueryData(queryKey);
      qc.setQueryData(queryKey, (current: unknown) => patchStatus(current, taskId, status));
      return { previous };
    },
    onError: (error, _variables, context) => {
      if (context?.previous !== undefined) {
        qc.setQueryData(queryKey, context.previous);
      }
      toast.error(error instanceof Error ? error.message : "Could not update task status");
    },
    onSuccess: () => {
      toast.success("Task moved");
    },
    onSettled: () => {
      void qc.invalidateQueries({ queryKey });
    },
  });

  function move(taskId: unknown, status: Status) {
    const idValue = String(taskId ?? "");
    if (idValue === "" || mutation.isPending) return;
    mutation.mutate({ taskId: idValue, status });
  }

  return (
    <>
      <PageHeading
        eyebrow="PROJECT WORK"
        title="Tasks"
        description="Move work forward and keep everyone on the same page."
      />

      {q.isError ? (
        <div className="error-panel" role="alert">
          <h3>Couldn&apos;t load tasks for this project</h3>
          <p>{q.error instanceof Error ? q.error.message : "Check your connection and retry."}</p>
          <button className="button-secondary" onClick={() => void q.refetch()}>Try again</button>
        </div>
      ) : (
        <div className="kanban-board">
          {COLUMNS.map((column) => {
            const tasks = rows.filter((task) => normalizeStatus(task["status"]) === column.status);
            return (
              <section className="kanban-column" key={column.status} aria-label={column.label}>
                <div className="kanban-heading">
                  <span>{column.label}</span>
                  <b>{tasks.length}</b>
                </div>
                {q.isLoading ? (
                  <div className="table-loading" aria-label="Loading tasks">
                    <span /><span /><span />
                  </div>
                ) : tasks.length === 0 ? (
                  <div className="column-empty">No tasks in this stage</div>
                ) : (
                  tasks.map((task, index) => {
                    const taskId = String(task["id"] ?? index);
                    const title = pretty(task["title"] ?? task["name"]);
                    const priority = String(task["priority"] ?? "medium").toLowerCase();
                    return (
                      <article className="task-card" key={taskId}>
                        <span className={`priority priority-${priority}`}>{pretty(task["priority"] ?? "Normal")}</span>
                        <h3>{title}</h3>
                        <p>{pretty(task["description"])}</p>
                        <div className="task-card-foot">
                          <small>{pretty(task["due_date"] ?? task["dueDate"] ?? "No due date")}</small>
                          <select
                            aria-label={`Move ${title} to status`}
                            value={column.status}
                            disabled={mutation.isPending}
                            onChange={(event) => move(task["id"], event.target.value as Status)}
                          >
                            {COLUMNS.map((option) => (
                              <option key={option.status} value={option.status}>{option.label}</option>
                            ))}
                          </select>
                        </div>
                      </article>
                    );
                  })
                )}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}

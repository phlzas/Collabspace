"use client";

import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { SearchableSelect, type SearchableSelectOption } from "@/components/ui/searchable-select";
import { tasksService } from "@/lib/api/services/tasks";
import { records, pretty } from "@/lib/api/services/workspace";
import { queryKeys } from "@/lib/api/queryKeys";

/**
 * The visible label IS the value sent to the API. There is no separate key,
 * so a card labelled "In Progress" always PATCHes `status: "In Progress"`.
 */
const COLUMNS = [
  { status: "Pending", label: "To-do" },
  { status: "In Progress", label: "In Progress" },
  { status: "In Review", label: "In Review" },
  { status: "Completed", label: "Completed Tasks" },
] as const;

type Status = (typeof COLUMNS)[number]["status"];

const STATUS_SELECT_OPTIONS: readonly SearchableSelectOption[] = COLUMNS.map((option) => ({
  value: option.status,
  label: option.label,
}));
const PRIORITY_OPTIONS: readonly SearchableSelectOption[] = ["Low", "Medium", "High", "Critical"].map(
  (option) => ({ value: option, label: option }),
);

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

function flattenKanban(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) return records(value);
  if (value === null || typeof value !== "object") return [];
  const root = value as Record<string, unknown>;
  const data = root.data !== null && typeof root.data === "object" ? root.data as Record<string, unknown> : root;
  const groups: Array<[Status, readonly string[]]> = [["Pending", ["pending", "to_do", "todo"]], ["In Progress", ["in_progress"]], ["In Review", ["in_review"]], ["Completed", ["completed"]]];
  const columns = data.columns !== null && typeof data.columns === "object" ? data.columns as Record<string, unknown> : data;
  const grouped = groups.flatMap(([status, keys]) => {
    const column = keys.map((key) => columns[key]).find((candidate) => candidate !== undefined) ?? columns[status] ?? columns[status.replaceAll(" ", "_")];
    const rows = Array.isArray(column) ? column : column !== null && typeof column === "object" && Array.isArray((column as Record<string, unknown>).tasks) ? (column as Record<string, unknown>).tasks as unknown[] : [];
    return rows.flatMap((row) => row !== null && typeof row === "object" ? [{ ...(row as Record<string, unknown>), status: (row as Record<string, unknown>).status ?? status }] : []);
  });
  if (grouped.length) return grouped;
  return records(value);
}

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
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [priority, setPriority] = useState("Medium");
  const queryKey = [...queryKeys.tasks.all, "kanban", projectId] as const;

  const q = useQuery({
    queryKey,
    queryFn: async () => {
      try {
        const board = await tasksService.kanban(projectId);
        if (flattenKanban(board).length) return board;
      } catch {
        // Fall back to the documented project_id task filter below.
      }
      return tasksService.list(`project_id=${encodeURIComponent(projectId)}&per_page=100`);
    },
  });

  const rows = useMemo(() => flattenKanban(q.data), [q.data]);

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

  async function createTask(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") ?? "").trim();
    if (!title) return;
    setSaving(true);
    try {
      await tasksService.create({ project_id: projectId, name: title, description: String(form.get("description") ?? ""), priority: String(form.get("priority") ?? "Medium"), due_date: String(form.get("due_date") ?? "") || undefined, status: "Pending" });
      toast.success("Task created");
      setShowCreate(false);
      await qc.invalidateQueries({ queryKey: queryKeys.tasks.all });
      await qc.invalidateQueries({ queryKey });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not create task");
    } finally { setSaving(false); }
  }

  return (
    <>
      <div className="project-section-actions"><h1>Tasks</h1><button className="button-primary" onClick={() => setShowCreate(true)}><Plus size={16} /> Create Task</button></div>
      {showCreate ? <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowCreate(false); }}><form className="modal-card" onSubmit={(event) => void createTask(event)}><h2>Create task</h2><label>Title<input name="title" required autoFocus /></label><label>Description<textarea name="description" rows={3} /></label><label>Priority<SearchableSelect name="priority" aria-label="Priority" options={PRIORITY_OPTIONS} value={priority} onValueChange={setPriority} /></label><label>Due date<input name="due_date" type="date" /></label><div className="modal-actions"><button type="button" className="button-quiet" onClick={() => setShowCreate(false)}>Cancel</button><button className="button-primary" disabled={saving}>{saving ? "Creating…" : "Create task"}</button></div></form></div> : null}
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
                <button className="kanban-add-task" onClick={() => setShowCreate(true)}><Plus size={13} /> Add Task</button>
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
                          <SearchableSelect
                            aria-label={`Move ${title} to status`}
                            className="w-auto min-w-[110px]"
                            compact
                            options={STATUS_SELECT_OPTIONS}
                            value={column.status}
                            disabled={mutation.isPending}
                            onValueChange={(value) => move(task["id"], value as Status)}
                          />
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

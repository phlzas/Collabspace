import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { TasksKanban } from "@/features/tasks/tasks-kanban";
import { tasksService } from "@/lib/api/services/tasks";

vi.mock("next/navigation", () => ({
  useParams: () => ({ id: "16" }),
}));

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/lib/api/services/tasks", () => ({
  tasksService: {
    kanban: vi.fn(),
    list: vi.fn(),
    create: vi.fn(),
    updateStatus: vi.fn(),
    get: vi.fn(),
  },
}));

const mocked = vi.mocked(tasksService);

function renderBoard() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <TasksKanban />
    </QueryClientProvider>,
  );
}

function kanbanPayload() {
  const task = (id: number, status: string) => ({
    id,
    name: `Task ${id}`,
    status,
    priority: "Medium",
    description: "",
  });
  return {
    data: {
      columns: {
        Pending: { tasks: [task(1, "Pending"), task(2, "Pending")] },
        "In Progress": { tasks: [task(3, "In Progress")] },
        "In Review": { tasks: [] },
        Completed: { tasks: [task(4, "Completed")] },
      },
    },
  };
}

describe("project task board", () => {
  beforeEach(() => {
    mocked.kanban.mockResolvedValue(kanbanPayload());
    mocked.list.mockResolvedValue({ data: [] });
    mocked.create.mockResolvedValue({ id: 5 });
  });

  it("renders each capitalized-column task exactly once", async () => {
    renderBoard();

    expect(await screen.findByText("Task 1")).toBeInTheDocument();
    expect(screen.getAllByText(/^Task \d$/)).toHaveLength(4);
    expect(screen.getAllByText("Task 1")).toHaveLength(1);
  });

  it("falls back to the project_id task filter when the board is empty", async () => {
    mocked.kanban.mockResolvedValue({ data: { columns: {} } });
    mocked.list.mockResolvedValue({
      data: [{ id: 9, name: "Fallback task", status: "Pending" }],
    });

    renderBoard();

    expect(await screen.findByText("Fallback task")).toBeInTheDocument();
    expect(mocked.list).toHaveBeenCalledWith("project_id=16&per_page=100");
  });

  it("creates a task with the upstream name field and project_id", async () => {
    renderBoard();

    fireEvent.click(screen.getByRole("button", { name: "Create Task" }));
    fireEvent.change(screen.getByLabelText("Title"), { target: { value: "New task" } });
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Details" } });
    fireEvent.click(screen.getByRole("button", { name: "Create task" }));

    await waitFor(() => expect(mocked.create).toHaveBeenCalledTimes(1));
    expect(mocked.create).toHaveBeenCalledWith({
      project_id: "16",
      name: "New task",
      description: "Details",
      priority: "Medium",
      status: "Pending",
    });
  });
});

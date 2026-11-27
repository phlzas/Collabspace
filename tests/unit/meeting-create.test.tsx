import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { toast } from "sonner";
import { MeetingsView } from "@/features/meetings/meetings-view";
import { meetingsService } from "@/lib/api/services/meetings";
import { projectsService } from "@/lib/api/services/projects";

vi.mock("sonner", () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock("@/lib/api/services/meetings", () => ({
  meetingsService: {
    list: vi.fn(),
    get: vi.fn(),
    create: vi.fn(),
    markAttendance: vi.fn(),
    generateSummary: vi.fn(),
  },
}));

vi.mock("@/lib/api/services/projects", () => ({
  projectsService: { list: vi.fn() },
}));

const mockedMeetings = vi.mocked(meetingsService);
const mockedProjects = vi.mocked(projectsService);

function renderView() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MeetingsView />
    </QueryClientProvider>,
  );
}

async function openCreateForm() {
  renderView();
  fireEvent.click(await screen.findByRole("button", { name: "Add Meeting" }));
  fireEvent.change(await screen.findByLabelText("Meeting title"), {
    target: { value: "Weekly sync" },
  });
  fireEvent.change(screen.getByLabelText("Date"), {
    target: { value: "2026-12-01" },
  });
}

function createdPayload() {
  expect(mockedMeetings.create).toHaveBeenCalledTimes(1);
  return mockedMeetings.create.mock.calls[0]?.[0];
}

describe("meeting create payload", () => {
  beforeEach(() => {
    mockedProjects.list.mockResolvedValue({ data: [{ id: 7, name: "Alpha project" }] });
    mockedMeetings.list.mockResolvedValue({ data: [] });
    mockedMeetings.create.mockResolvedValue({ id: 1 });
  });

  it("sends the trimmed meeting link when the field is filled", async () => {
    await openCreateForm();

    fireEvent.change(screen.getByLabelText("Meeting link"), {
      target: { value: "  https://meet.example.com/abc  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Schedule" }));

    await waitFor(() => expect(mockedMeetings.create).toHaveBeenCalledTimes(1));
    expect(createdPayload()).toMatchObject({
      meeting_link: "https://meet.example.com/abc",
    });
  });

  it("shows a validation error and does not submit when the meeting link is blank", async () => {
    await openCreateForm();

    const scheduleButton = screen.getByRole("button", { name: "Schedule" });
    scheduleButton.closest("form")?.setAttribute("novalidate", "");
    fireEvent.click(scheduleButton);

    expect(mockedMeetings.create).not.toHaveBeenCalled();
    expect(vi.mocked(toast.error)).toHaveBeenCalledWith("Enter a meeting link.");
  });
});

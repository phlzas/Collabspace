import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProfileView } from "@/features/profile/profile-view";
import { profileService } from "@/lib/api/services/profile";

vi.mock("@/lib/api/services/profile", () => ({
  profileService: { me: vi.fn(), tasks: vi.fn(), files: vi.fn(), update: vi.fn() },
}));

const mocked = vi.mocked(profileService);

function renderProfile() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><ProfileView /></QueryClientProvider>);
}

describe("profile view", () => {
  beforeEach(() => {
    mocked.me.mockResolvedValue({
      user: { name: "Mohamed Salah", email: "mohamed@example.com", job_title: "Designer", current_project: { name: "Workspace" } },
      stats: { completed_tasks: 140, hours_worked: 345 },
      recent_activities: [],
    });
    mocked.tasks.mockResolvedValue({ data: [{ id: 1, name: "Create wireframes", status: "Pending" }, { id: 2, name: "Update design system", status: "Completed" }] });
    mocked.files.mockResolvedValue({ data: [{ id: 7, name: "Design mockups.pdf", mime_type: "application/pdf", size: 1024, uploader_name: "Ahmed Hassan", url: "/files/7" }] });
  });

  it("shows live profile stats and task groups", async () => {
    renderProfile();
    expect(await screen.findByRole("heading", { name: "Mohamed Salah" })).toBeInTheDocument();
    expect(screen.getByText("140")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Tasks" }));
    expect(await screen.findByText("Create wireframes")).toBeInTheDocument();
    expect(screen.getByText("Update design system")).toBeInTheDocument();
  });

  it("loads profile files from the documented profile-files endpoint", async () => {
    renderProfile();
    expect(await screen.findByRole("heading", { name: "Mohamed Salah" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Files" }));
    expect(await screen.findByText("Design mockups.pdf")).toBeInTheDocument();
    expect(mocked.files).toHaveBeenCalledTimes(1);
  });
});

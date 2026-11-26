import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@tanstack/react-query", () => ({
  useQuery: () => ({
    data: {
      overview: {
        tasks: {
          pending: 115,
          in_progress: 62,
          completed: 132,
          completion_rate: 38.4,
        },
      },
      active_projects: { items: [] },
      tasks: { items: [] },
      recent_files: { items: [] },
      teams: { items: [] },
      upcoming_meetings: { items: [] },
      project_overview: { data: [] },
    },
    isLoading: false,
    isError: false,
  }),
}));

import Dashboard from "@/app/(app)/page";

describe("dashboard task overview", () => {
  it("renders task totals from the API overview payload", () => {
    render(<Dashboard />);

    expect(screen.getByText("115")).toBeInTheDocument();
    expect(screen.getByText("62")).toBeInTheDocument();
    expect(screen.getByText("132")).toBeInTheDocument();
    expect(screen.getByText("38.4%")).toBeInTheDocument();
  });
});

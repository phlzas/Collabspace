import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AssistantView } from "@/features/assistant/assistant-view";
import { workspaceApi } from "@/lib/api/services/workspace";

vi.mock("@/lib/api/services/workspace", () => ({ workspaceApi: { ask: vi.fn() } }));

describe("assistant view", () => {
  it("sends a question to the workspace AI endpoint and displays the answer", async () => {
    vi.mocked(workspaceApi.ask).mockResolvedValue({ answer: "Your next focus is the open review tasks." });
    render(<AssistantView />);

    fireEvent.change(screen.getByRole("textbox", { name: "Message to CollabSpace AI" }), { target: { value: "What should I focus on?" } });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    expect(await screen.findByText("What should I focus on?")).toBeInTheDocument();
    await waitFor(() => expect(workspaceApi.ask).toHaveBeenCalledWith("What should I focus on?"));
    expect(await screen.findByText("Your next focus is the open review tasks.")).toBeInTheDocument();
  });
});

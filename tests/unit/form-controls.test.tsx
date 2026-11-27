import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

describe("shared form controls", () => {
  it("renders Input with the shared control styling and interaction states", () => {
    render(<Input aria-label="Project name" placeholder="Enter a name" />);

    const input = screen.getByLabelText("Project name");

    expect(input).toHaveClass("transition-colors");
    expect(input).toHaveClass("h-control");
    expect(input).toHaveClass("rounded-control");
    expect(input).toHaveClass("border-input");
    expect(input).toHaveClass("bg-surface");
    expect(input).toHaveClass("placeholder:text-muted-foreground");
    expect(input).toHaveClass("hover:border-primary/50");
    expect(input).toHaveClass("focus-visible:ring-ring/40");
    expect(input).toHaveClass("disabled:bg-surface-muted");
  });

  it("forwards props and aria attributes to Textarea", () => {
    render(
      <Textarea
        aria-describedby="description-hint"
        aria-label="Description"
        data-testid="description-field"
        disabled
        placeholder="Add details"
        rows={4}
      />,
    );

    const textarea = screen.getByTestId("description-field");

    expect(textarea).toBe(screen.getByLabelText("Description"));
    expect(textarea).toHaveAttribute("aria-describedby", "description-hint");
    expect(textarea).toHaveAttribute("placeholder", "Add details");
    expect(textarea).toHaveAttribute("rows", "4");
    expect(textarea).toBeDisabled();
    expect(textarea).toHaveClass("transition-colors");
    expect(textarea).toHaveClass("min-h-control");
  });
});

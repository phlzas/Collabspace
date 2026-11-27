import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  SearchableSelect,
  type SearchableSelectOption,
} from "@/components/ui/searchable-select";

const options: readonly SearchableSelectOption[] = [
  { value: "design", label: "Design Review" },
  { value: "dev", label: "Development Sync" },
  { value: "qa", label: "QA Checklist" },
];

function renderSelect() {
  const onValueChange = vi.fn();

  function Harness() {
    const [value, setValue] = useState("");
    return (
      <SearchableSelect
        options={options}
        value={value}
        onValueChange={(next) => {
          onValueChange(next);
          setValue(next);
        }}
        placeholder="Select a task"
        name="task"
      />
    );
  }

  render(<Harness />);
  return { onValueChange };
}

function openSearch() {
  fireEvent.click(screen.getByRole("button", { name: "Select a task" }));
  return screen.getByRole("combobox");
}

describe("SearchableSelect", () => {
  it("filters options by their visible label text", () => {
    renderSelect();
    const search = openSearch();

    expect(screen.getByRole("option", { name: "Design Review" })).toBeInTheDocument();

    fireEvent.change(search, { target: { value: "check" } });

    expect(screen.queryByRole("option", { name: "Design Review" })).not.toBeInTheDocument();
    expect(screen.getByRole("option", { name: "QA Checklist" })).toBeInTheDocument();
  });

  it("selects the active option with ArrowDown followed by Enter", () => {
    const { onValueChange } = renderSelect();
    const search = openSearch();

    fireEvent.keyDown(search, { key: "ArrowDown" });
    fireEvent.keyDown(search, { key: "Enter" });

    expect(onValueChange).toHaveBeenCalledWith("design");
  });

  it("closes on Escape without changing the value", () => {
    const { onValueChange } = renderSelect();
    const search = openSearch();

    fireEvent.keyDown(search, { key: "ArrowDown" });
    fireEvent.keyDown(search, { key: "Escape" });

    expect(onValueChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("keeps the hidden form input in sync with the selected value", () => {
    renderSelect();
    const search = openSearch();

    fireEvent.change(search, { target: { value: "sync" } });
    fireEvent.keyDown(search, { key: "Enter" });

    expect(document.querySelector<HTMLInputElement>('input[name="task"]')?.value).toBe("dev");
  });
});

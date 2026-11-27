"use client";

import * as Popover from "@radix-ui/react-popover";
import { ChevronDown } from "lucide-react";
import { useId, useMemo, useRef, useState, type JSX, type KeyboardEvent } from "react";
import { cn } from "@/lib/utils/cn";

export interface SearchableSelectOption {
  readonly value: string;
  readonly label: string;
  readonly disabled?: boolean;
}

export interface SearchableSelectProps {
  options: readonly SearchableSelectOption[];
  value: string;
  onValueChange: (value: string) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyMessage?: string;
  name?: string;
  id?: string;
  "aria-label"?: string;
  disabled?: boolean;
  required?: boolean;
  compact?: boolean;
  className?: string;
}

function enabledIndices(options: readonly SearchableSelectOption[]): number[] {
  return options.flatMap((option, index) => (option.disabled ? [] : [index]));
}

export function SearchableSelect(props: SearchableSelectProps): JSX.Element {
  const {
    options,
    value,
    onValueChange,
    placeholder = "Select an option",
    searchPlaceholder = "Search options",
    emptyMessage = "No options found",
    name,
    id,
    "aria-label": ariaLabel,
    disabled = false,
    required = false,
    compact = false,
    className,
  } = props;

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const generatedId = useId();
  const listId = `${generatedId}-listbox`;
  const optionId = (index: number): string => `${generatedId}-option-${index}`;

  const filtered = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return needle
      ? options.filter((option) => option.label.toLocaleLowerCase().includes(needle))
      : options.slice();
  }, [options, query]);

  const selectable = useMemo(() => enabledIndices(filtered), [filtered]);
  const effectiveActiveIndex = selectable.includes(activeIndex) ? activeIndex : -1;
  const activeOption = effectiveActiveIndex >= 0 ? filtered[effectiveActiveIndex] : undefined;
  const activeDescendantId =
    activeOption && !activeOption.disabled ? optionId(effectiveActiveIndex) : undefined;
  const selected = options.find((option) => option.value === value);

  function handleOpenChange(nextOpen: boolean): void {
    setOpen(nextOpen);
    if (!nextOpen) return;

    setQuery("");
    const enabled = enabledIndices(options);
    const selectedIndex = options.findIndex((option) => option.value === value);
    setActiveIndex(enabled.includes(selectedIndex) ? selectedIndex : -1);
  }

  function select(option: SearchableSelectOption): void {
    onValueChange(option.value);
    setOpen(false);
  }

  function moveActive(direction: 1 | -1): void {
    if (selectable.length === 0) return;
    const position = selectable.indexOf(effectiveActiveIndex);
    const nextPosition =
      position === -1
        ? direction === 1
          ? 0
          : selectable.length - 1
        : (position + direction + selectable.length) % selectable.length;
    const next = selectable[nextPosition];
    if (next !== undefined) setActiveIndex(next);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        moveActive(1);
        break;
      case "ArrowUp":
        event.preventDefault();
        moveActive(-1);
        break;
      case "Home":
        event.preventDefault();
        if (selectable[0] !== undefined) setActiveIndex(selectable[0]);
        break;
      case "End": {
        event.preventDefault();
        const last = selectable[selectable.length - 1];
        if (last !== undefined) setActiveIndex(last);
        break;
      }
      case "Enter": {
        event.preventDefault();
        const target = activeOption ?? filtered[selectable[0] ?? -1];
        if (target && !target.disabled) select(target);
        break;
      }
      case "Escape":
        event.preventDefault();
        setOpen(false);
        break;
      case "Tab":
        setOpen(false);
        break;
      default:
        break;
    }
  }

  return (
    <Popover.Root open={open} onOpenChange={handleOpenChange}>
      <Popover.Trigger asChild>
        <button
          type="button"
          id={id}
          disabled={disabled}
          aria-label={ariaLabel}
          className={cn(
            "searchable-select-trigger",
            compact && "searchable-select-compact",
            className,
          )}
        >
          <span className={cn("truncate", !selected && "text-muted-foreground")}>
            {selected ? selected.label : placeholder}
          </span>
          <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        </button>
      </Popover.Trigger>

      {name ? <input type="hidden" name={name} value={value} readOnly /> : null}

      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="searchable-select-content z-[110] w-[var(--radix-popover-trigger-width)] rounded-card border border-border bg-surface p-1 text-foreground shadow-popover"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            inputRef.current?.focus();
          }}
        >
          <div className="searchable-select-search-wrap">
            <input
              ref={inputRef}
              type="text"
              role="combobox"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={searchPlaceholder}
              aria-expanded={open}
              aria-controls={listId}
              aria-activedescendant={activeDescendantId}
              aria-autocomplete="list"
              aria-required={required || undefined}
              className="searchable-select-search"
            />
          </div>

          <div className="searchable-select-list">
            <div id={listId} role="listbox" aria-label={ariaLabel ?? "Options"}>
              {filtered.length === 0 ? (
                <div className="searchable-select-empty">{emptyMessage}</div>
              ) : (
                filtered.map((option, index) => (
                  <div
                    key={option.value}
                    id={optionId(index)}
                    role="option"
                    aria-selected={option.value === value}
                    aria-disabled={option.disabled || undefined}
                    data-active={index === effectiveActiveIndex || undefined}
                    data-disabled={option.disabled || undefined}
                    className="searchable-select-option"
                    onPointerDown={(event) => event.preventDefault()}
                    onMouseEnter={() => {
                      if (!option.disabled) setActiveIndex(index);
                    }}
                    onClick={() => {
                      if (!option.disabled) select(option);
                    }}
                  >
                    {option.label}
                  </div>
                ))
              )}
            </div>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

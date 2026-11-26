"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

export interface PaginationProps {
  readonly page: number;
  readonly perPage: number;
  readonly total: number;
  readonly onPageChange: (page: number) => void;
}

/** Page controls for API lists; hides itself when there is only one page. */
export function Pagination({ page, perPage, total, onPageChange }: PaginationProps) {
  const size = Math.max(1, perPage);
  const pageCount = Math.max(1, Math.ceil(total / size));
  if (total <= 0) return null;

  const current = Math.min(Math.max(1, page), pageCount);
  const previous = Math.max(1, current - 1);
  const next = Math.min(pageCount, current + 1);

  return (
    <nav className="pagination" aria-label="Pagination">
      <button
        type="button"
        className="button-secondary"
        onClick={() => onPageChange(previous)}
        disabled={current === 1}
        aria-label="Previous page"
      >
        <ChevronLeft size={15} aria-hidden="true" />
        Previous
      </button>
      <span aria-live="polite">Page {current} of {pageCount}</span>
      <button
        type="button"
        className="button-secondary"
        onClick={() => onPageChange(next)}
        disabled={current === pageCount}
        aria-label="Next page"
      >
        Next
        <ChevronRight size={15} aria-hidden="true" />
      </button>
    </nav>
  );
}

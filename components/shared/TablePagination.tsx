"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

export const TABLE_PAGE_SIZES = [10, 25, 50] as const;

interface TablePaginationProps {
  /** 1-based current page (already clamped to the page count). */
  page: number;
  pageSize: number;
  totalItems: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

/** Footer for client-side paginated tables: range summary, page size and prev/next controls. */
export function TablePagination({ page, pageSize, totalItems, onPageChange, onPageSizeChange }: TablePaginationProps) {
  const pageCount = Math.max(1, Math.ceil(totalItems / pageSize));
  const first = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, totalItems);
  const buttonClass =
    "inline-flex h-8 w-8 items-center justify-center rounded-full border border-grey-300 text-on-surface transition-colors hover:bg-grey-100 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="flex flex-col gap-3 border-t border-grey-100 px-5 py-3 text-xs text-grey-600 sm:flex-row sm:items-center sm:justify-between">
      <span>
        Showing {first}–{last} of {totalItems}
      </span>
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2">
          Rows per page
          <select
            value={pageSize}
            onChange={(e) => onPageSizeChange(Number(e.target.value))}
            className="rounded-lg border border-grey-300 bg-white px-2 py-1 text-xs text-on-surface outline-none focus:border-primary"
          >
            {TABLE_PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
        <span>
          Page {page} of {pageCount}
        </span>
        <div className="flex items-center gap-1">
          <button
            type="button"
            aria-label="Previous page"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className={buttonClass}
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next page"
            disabled={page >= pageCount}
            onClick={() => onPageChange(page + 1)}
            className={buttonClass}
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}

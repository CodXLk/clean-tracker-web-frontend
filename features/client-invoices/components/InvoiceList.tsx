"use client";

import { useMemo, useState, type ReactNode } from "react";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { SearchInput } from "@/components/shared/SearchInput";
import { TablePagination, TABLE_PAGE_SIZES } from "@/components/shared/TablePagination";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";

export interface InvoiceListProps<T> {
  rows: T[] | undefined;
  loading: boolean;
  error: unknown;
  /** Texts a row is found by. */
  searchText: (row: T) => string;
  searchPlaceholder: string;
  states: string[];
  stateOf: (row: T) => string;
  columns: string[];
  renderRow: (row: T) => ReactNode;
  empty: string;
  action?: ReactNode;
}

/** A searchable table of invoices with a filter on their state. */
export function InvoiceList<T>({ rows, loading, error, searchText, searchPlaceholder, states, stateOf, columns, renderRow, empty, action }: InvoiceListProps<T>) {
  const [search, setSearch] = useState("");
  const [state, setState] = useState("");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(TABLE_PAGE_SIZES[0]);
  const found = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (rows ?? []).filter((r) => (!state || stateOf(r) === state) && (!q || searchText(r).toLowerCase().includes(q)));
  }, [rows, search, state, searchText, stateOf]);
  const currentPage = Math.min(page, Math.max(1, Math.ceil(found.length / pageSize)));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder={searchPlaceholder} className="w-full sm:max-w-xs" />
        <select
          aria-label="Show"
          value={state}
          onChange={(e) => { setState(e.target.value); setPage(1); }}
          className="h-10 rounded-xl border border-grey-300 bg-white px-3 text-sm text-on-surface outline-none focus:border-primary"
        >
          <option value="">All invoices</option>
          {states.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        {action && <div className="sm:ml-auto">{action}</div>}
      </div>
      <div className="overflow-hidden rounded-2xl bg-surface shadow-sm">
        {loading ? (
          <div className="flex justify-center py-16"><LoadingSpinner /></div>
        ) : error ? (
          <p role="alert" className="p-6 text-sm font-medium text-error">{getErrorMessage(error)}</p>
        ) : found.length === 0 ? (
          <p className="px-6 py-14 text-center text-sm text-body-2">{rows?.length ? "Nothing matches your search." : empty}</p>
        ) : (
          <>
            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[820px] text-left text-sm">
                <thead>
                  <tr className="border-b border-grey-300 text-xs text-grey-600">
                    {columns.map((c) => <th key={c} className="px-5 py-3 font-medium">{c}</th>)}
                    <th className="px-5 py-3"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>{found.slice((currentPage - 1) * pageSize, currentPage * pageSize).map(renderRow)}</tbody>
              </table>
            </div>
            <TablePagination
              page={currentPage}
              pageSize={pageSize}
              totalItems={found.length}
              onPageChange={setPage}
              onPageSizeChange={(size) => { setPageSize(size); setPage(1); }}
            />
          </>
        )}
      </div>
    </div>
  );
}

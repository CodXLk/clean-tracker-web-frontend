"use client";

import { useState } from "react";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { useAmountChanges } from "@/features/site-amounts/hooks/useSiteAmounts";
import { formatDate } from "@/lib/utils/format";

const when = (iso: string) => new Date(iso).toLocaleString("en-AU", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" });

/** Who changed the amounts, when, why, and what they were before. `siteId` null = the company defaults. */
export function ChangeLog({ siteId }: { siteId: string | null }) {
  const [open, setOpen] = useState(false);
  const { data = [], isLoading, error } = useAmountChanges(siteId, open);
  return (
    <div className="border-t border-grey-100 pt-3">
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="text-sm font-semibold text-primary hover:underline">
        {open ? "Hide the change log" : "Show who changed these amounts"}
      </button>
      {open && (isLoading ? (
        <div className="flex justify-center py-4"><LoadingSpinner /></div>
      ) : error ? (
        <p role="alert" className="mt-2 text-sm text-error">{getErrorMessage(error)}</p>
      ) : data.length === 0 ? (
        <p className="mt-2 text-sm text-grey-500">No changes recorded yet. Changes are recorded from now on.</p>
      ) : (
        <ul className="mt-2 max-h-96 divide-y divide-grey-100 overflow-y-auto text-sm">
          {data.map((c) => (
            <li key={c.id} className="py-2">
              <p className="text-on-surface">
                <span className="font-medium">{c.item}</span> from {formatDate(c.effectiveFrom)}: {c.before ?? "not set"} → {c.after ?? "not set"}
              </p>
              <p className="text-xs text-grey-600">
                {c.changedBy ?? "Someone"}, {when(c.changedAt)}{c.reason ? `. Reason: ${c.reason}` : ""}
              </p>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

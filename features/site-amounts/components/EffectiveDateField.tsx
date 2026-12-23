"use client";

import { DateInput } from "@/components/shared/DateInput";
import type { useAmountsForm } from "@/features/site-amounts/hooks/useSiteAmounts";
import { formatDate } from "@/lib/utils/format";

/** When the amounts being entered start, what changes, and whether they also override amounts set from later dates. */
export function EffectiveDateField({ amounts }: { amounts: ReturnType<typeof useAmountsForm> }) {
  const { from, setFrom, changes, later, replaceLater, setReplaceLater, needsReason, reason, setReason, current } = amounts;
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-primary/30 bg-primary/5 p-3">
      <label className="flex w-fit flex-col gap-1 text-sm font-medium text-on-surface">
        Effective date
        <DateInput aria-label="Effective date" value={from} onValueChange={setFrom}
          className="h-9 w-40 rounded-lg border border-grey-300 bg-white px-2.5 text-sm font-normal text-on-surface" />
      </label>
      <p className="text-xs text-grey-600">
        The amounts apply to work from this date. Invoices that aren&apos;t approved yet are updated; approved and paid invoices keep
        their amounts.
      </p>
      {current && changes.length > 0 && from && (
        <div className="text-sm text-on-surface">
          <p className="font-medium">From {formatDate(from)}:</p>
          <ul className="list-inside list-disc">
            {changes.map((c) => <li key={c}>{c}</li>)}
          </ul>
        </div>
      )}
      {later.length > 0 && (
        <label className="flex items-start gap-2 text-sm text-on-surface">
          <input type="checkbox" className="mt-0.5 h-4 w-4 rounded border-grey-300" checked={replaceLater}
            onChange={(e) => setReplaceLater(e.target.checked)} />
          <span>
            Also override the amounts already set from {later.map((d) => formatDate(d)).join(", ")}
            <span className="block text-xs text-grey-600">
              {replaceLater ? "Those later amounts are removed." : `The new amounts stop on the day before ${formatDate(later[0])}.`}
            </span>
          </span>
        </label>
      )}
      {needsReason && (
        <label className="flex max-w-xl flex-col gap-1 text-sm font-medium text-on-surface">
          Reason for the change
          <input value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} placeholder="e.g. New contract from the client"
            className="h-9 rounded-lg border border-grey-300 bg-white px-2.5 text-sm font-normal text-on-surface" />
          <span className="text-xs font-normal text-grey-600">Kept in the change log with your name.</span>
        </label>
      )}
    </div>
  );
}

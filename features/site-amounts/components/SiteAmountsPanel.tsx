"use client";

import { useState } from "react";
import { AlertTriangle, Trash2 } from "lucide-react";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { ChangeLog } from "@/features/site-amounts/components/ChangeLog";
import { EffectiveDateField } from "@/features/site-amounts/components/EffectiveDateField";
import { SiteAmountFields } from "@/features/site-amounts/components/SiteAmountFields";
import {
  useAmountsForm,
  useRemoveSiteAmount,
  useSaveSiteAmounts,
  useSitesMissingAmounts,
  type AmountPart,
} from "@/features/site-amounts/hooks/useSiteAmounts";
import { amountText, payDetails, type PayAmount, type SiteAmounts } from "@/features/site-amounts/lib/amounts";
import { formatDate } from "@/lib/utils/format";

/** A site's client, cleaning and supervisor amounts: edit them from a date, and see what applied before. */
export function SiteAmountsPanel({ siteId }: { siteId: string }) {
  const amounts = useAmountsForm(siteId);
  const { query, current, form, setForm, reset, build } = amounts;
  const save = useSaveSiteAmounts();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  if (query.isLoading) return <div className="flex justify-center py-8"><LoadingSpinner /></div>;
  if (!current) return <p role="alert" className="p-4 text-sm text-error">{getErrorMessage(query.error)}</p>;
  if (!current.generalSite) {
    return <p className="p-4 text-sm text-grey-600">Work order sites are priced on each work order, so they have no site amounts.</p>;
  }

  async function onSave() {
    setSaved(null);
    setError(null);
    const { request, error: problem } = build();
    if (problem) return setError(problem);
    if (!request) return setError("Nothing has changed.");
    try {
      const { updatedInvoices } = await save.mutateAsync({ siteId, request });
      reset();
      setSaved(updatedInvoices ? `Saved. ${updatedInvoices} invoice${updatedInvoices === 1 ? "" : "s"} not approved yet ${updatedInvoices === 1 ? "was" : "were"} updated.` : "Saved.");
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {current.missing.length > 0 && (
        <p className="flex items-start gap-2 rounded-xl bg-status-pending/10 px-3 py-2 text-sm text-status-pending">
          <AlertTriangle size={16} className="mt-0.5 shrink-0" />
          Nobody can create an invoice for this site until these are set: {current.missing.join(", ")}.
        </p>
      )}
      <SiteAmountFields value={form} onChange={(v) => { setSaved(null); setForm(v); }} />
      {current.supervision?.companyDefault && form.supervision.amount.trim() === "" && (
        <p className="text-xs text-grey-500">
          The company default supervisor amount applies here: {amountText(current.supervision)}. Enter one above to use a different amount.
        </p>
      )}
      <EffectiveDateField amounts={amounts} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={save.isPending} onClick={() => void onSave()}
          className="h-9 rounded-full bg-primary px-5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
          {save.isPending ? "Saving…" : "Save amounts"}
        </button>
        {saved && <span role="status" className="text-sm text-success">{saved}</span>}
      </div>
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      <History amounts={current} onError={setError} />
      <ChangeLog siteId={siteId} />
    </div>
  );
}

function History({ amounts, onError }: { amounts: SiteAmounts; onError: (e: string | null) => void }) {
  const remove = useRemoveSiteAmount();
  if (amounts.history.length === 0) return null;

  async function onRemove(effectiveFrom: string, part: AmountPart, name: string) {
    if (!window.confirm(`Remove the ${name} set from ${formatDate(effectiveFrom)}?`)) return;
    onError(null);
    try {
      await remove.mutateAsync({ siteId: amounts.siteId, effectiveFrom, part });
    } catch (e) {
      onError(getErrorMessage(e));
    }
  }

  const cell = (effectiveFrom: string, part: AmountPart, name: string,
    a: { type: PayAmount["type"]; amount: number } | null | undefined, details?: string) => (
    <td className="py-2 pr-3 align-top">
      {a ? (
        <span className="flex items-start gap-1">
          <span>
            {amountText(a)}
            {details && <span className="block text-[11px] text-grey-500">{details}</span>}
          </span>
          <button type="button" disabled={remove.isPending} onClick={() => void onRemove(effectiveFrom, part, name)}
            aria-label={`Remove ${name} from ${formatDate(effectiveFrom)}`}
            className="rounded-full p-1 text-grey-400 hover:bg-error/10 hover:text-error">
            <Trash2 size={13} />
          </button>
        </span>
      ) : (
        <span className="text-grey-400">no change</span>
      )}
    </td>
  );

  return (
    <div className="overflow-x-auto border-t border-grey-100 pt-3">
      <h4 className="mb-1 text-xs font-semibold uppercase text-grey-500">History</h4>
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="text-xs text-grey-500">
          <tr>
            <th className="py-1 pr-3">Effective date</th>
            <th className="py-1 pr-3">Client</th>
            <th className="py-1 pr-3">Per cleaner</th>
            <th className="py-1 pr-3">Per supervisor</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-grey-100">
          {amounts.history.map((h) => (
            <tr key={h.effectiveFrom}>
              <td className="whitespace-nowrap py-2 pr-3 align-top">{formatDate(h.effectiveFrom)}</td>
              {cell(h.effectiveFrom, "CLIENT", "client amount", h.client)}
              {cell(h.effectiveFrom, "CLEANING", "cleaning amount", h.cleaning, h.cleaning ? payDetails(h.cleaning) : undefined)}
              {cell(h.effectiveFrom, "SUPERVISION", "supervisor amount", h.supervision, h.supervision ? payDetails(h.supervision) : undefined)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Sites nobody can invoice for yet, with a shortcut to each. */
export function SitesMissingAmounts({ onSelect }: { onSelect: (siteId: string) => void }) {
  const { data = [] } = useSitesMissingAmounts();
  if (data.length === 0) return null;
  return (
    <section className="rounded-2xl border border-status-pending/40 bg-status-pending/5 p-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-on-surface">
        <AlertTriangle size={16} className="text-status-pending" /> {data.length} site{data.length === 1 ? "" : "s"} can&apos;t be invoiced yet
      </h3>
      <p className="mb-2 mt-1 text-xs text-grey-600">Cleaners and supervisors can&apos;t create invoices for these sites until every amount is set.</p>
      <ul className="flex max-h-56 flex-col divide-y divide-grey-200 overflow-y-auto text-sm">
        {data.map((s) => (
          <li key={s.siteId} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
            <span className="min-w-0">
              <span className="font-medium text-on-surface">{s.siteName}</span>
              <span className="ml-2 text-xs text-grey-600">needs {s.missing.join(", ")}</span>
            </span>
            <button type="button" onClick={() => onSelect(s.siteId)} className="text-sm font-semibold text-primary hover:underline">Set amounts</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

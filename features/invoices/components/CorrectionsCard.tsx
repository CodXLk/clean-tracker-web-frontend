"use client";

import { useState } from "react";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import {
  SECTION_LABELS,
  formatMoney,
  useAddCorrection,
  useRemoveCorrection,
  type Invoice,
  type PartRole,
} from "@/features/invoices/hooks/useInvoices";
import { dateTimeText, dayText } from "@/features/invoices/lib/format";

const input = "h-9 rounded-lg border border-grey-300 bg-white px-2.5 text-sm text-on-surface";
const label = "flex flex-col gap-1 text-xs text-grey-600";

/** A paid invoice never changes: money added or taken back afterwards goes on the person's next invoice. */
export function CorrectionsCard({ inv }: { inv: Invoice }) {
  const remove = useRemoveCorrection();
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!inv.can.correct && inv.corrections.length === 0) return null;

  async function onRemove(correctionId: string) {
    if (!window.confirm("Remove this correction?")) return;
    setError(null);
    try {
      await remove.mutateAsync({ id: inv.id, correctionId });
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }

  return (
    <section className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-on-surface">Corrections</h3>
          <p className="text-xs text-grey-500">
            This invoice is paid, so it stays as it is. A correction is added to or taken off {inv.can.correct ? `${inv.personName}'s` : "your"} next invoice.
          </p>
        </div>
        {inv.can.correct && !adding && (
          <button type="button" onClick={() => setAdding(true)}
            className="rounded-full border border-grey-300 px-4 py-1.5 text-sm font-semibold text-ink hover:bg-grey-50">Correct this invoice</button>
        )}
      </div>
      {adding && <CorrectionForm inv={inv} onClose={() => setAdding(false)} />}
      {inv.corrections.length > 0 && (
        <ul className="mt-3 divide-y divide-grey-100 border-t border-grey-100 text-sm">
          {inv.corrections.map((c) => (
            <li key={c.id} className="flex items-start justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="text-on-surface">
                  <span className="font-semibold">{(c.amount ?? 0) > 0 ? "+" : ""}{formatMoney(c.amount)}</span> · {c.reason}
                </p>
                <p className="text-xs text-grey-600">
                  {c.about ?? `Whole ${c.role === "CLEANER" ? "cleaner" : "supervisor"} part`} · {c.createdBy}, {dateTimeText(c.createdAt)} ·{" "}
                  {c.invoiceNumber ? `on invoice ${c.invoiceNumber}` : "goes on the next approved invoice"}
                </p>
              </div>
              {inv.can.correct && !c.invoiceNumber && (
                <button type="button" disabled={remove.isPending} onClick={() => void onRemove(c.id)}
                  className="shrink-0 text-xs font-semibold text-error hover:underline">Remove</button>
              )}
            </li>
          ))}
        </ul>
      )}
      {error && <p role="alert" className="mt-2 text-sm text-error">{error}</p>}
    </section>
  );
}

function CorrectionForm({ inv, onClose }: { inv: Invoice; onClose: () => void }) {
  const add = useAddCorrection();
  const [about, setAbout] = useState("");
  const [takeOff, setTakeOff] = useState(false);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!about) return setError("Choose what the correction is about.");
    if (!/^\d{1,7}(\.\d{1,2})?$/.test(amount.trim()) || Number(amount) === 0) return setError("Enter an amount above 0, with at most 2 decimals.");
    if (!reason.trim()) return setError("Add a reason. The person sees it on their next invoice.");
    setError(null);
    const part = about.startsWith("part:") ? (about.slice(5) as PartRole) : null;
    try {
      await add.mutateAsync({
        id: inv.id,
        input: { lineId: part ? null : about, role: part, amount: takeOff ? -Number(amount) : Number(amount), reason: reason.trim() },
      });
      onClose();
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }

  return (
    <div className="mt-3 rounded-xl border border-grey-200 bg-grey-50 p-3">
      <div className="flex flex-wrap items-end gap-2">
        <label className={`${label} min-w-64 flex-1`}>
          What is it about?
          <select className={input} value={about} onChange={(e) => setAbout(e.target.value)}>
            <option value="">Choose…</option>
            {inv.parts.filter((p) => p.lineCount > 0).map((p) => (
              <option key={p.role} value={`part:${p.role}`}>The whole {p.label.toLowerCase()} part</option>
            ))}
            {inv.lines.map((l) => (
              <option key={l.id} value={l.id}>
                {[dayText(l.lineDate), l.siteName, SECTION_LABELS[l.section], formatMoney(l.amount)].filter(Boolean).join(" · ")}
              </option>
            ))}
          </select>
        </label>
        <label className={label}>
          Correction
          <select className={input} value={takeOff ? "off" : "add"} onChange={(e) => setTakeOff(e.target.value === "off")}>
            <option value="add">Add to pay</option>
            <option value="off">Take off pay</option>
          </select>
        </label>
        <label className={label}>
          Amount ($)
          <input inputMode="decimal" className={`${input} w-28`} value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <label className={`${label} min-w-64 flex-1`}>
          Reason (the person sees it)
          <input className={input} value={reason} maxLength={400} placeholder="e.g. 2 hours were missing on this day" onChange={(e) => setReason(e.target.value)} />
        </label>
        <button type="button" disabled={add.isPending} onClick={() => void save()}
          className="h-9 rounded-full bg-primary px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
          {add.isPending ? "Saving…" : "Save correction"}
        </button>
        <button type="button" onClick={onClose} className="h-9 rounded-full border border-grey-300 px-4 text-sm font-semibold text-ink hover:bg-grey-100">Cancel</button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-error">{error}</p>}
    </div>
  );
}

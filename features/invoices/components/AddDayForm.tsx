"use client";

import { useState } from "react";
import { DateInput } from "@/components/shared/DateInput";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { useAddInvoiceDay, useDayOptions, type DayOption, type Invoice, type PartRole } from "@/features/invoices/hooks/useInvoices";
import { todayISODate } from "@/lib/utils/format";

const input = "h-9 rounded-lg border border-grey-300 bg-white px-2.5 text-sm text-on-surface";
const keyOf = (o: DayOption) => o.workOrderId ?? o.siteId ?? o.title;

/** Adds a day worked without a check-in. Management reviews one the person added; one management added counts as accepted. */
export function AddDayForm({ inv, role, onClose }: { inv: Invoice; role: PartRole; onClose: () => void }) {
  const options = useDayOptions(inv.id, true);
  const add = useAddInvoiceDay();
  const [target, setTarget] = useState("");
  const [date, setDate] = useState("");
  const [hours, setHours] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const mine = (options.data ?? []).filter((o) => o.role === role);
  const today = todayISODate();
  const last = inv.periodTo < today ? inv.periodTo : today;

  async function save() {
    const option = mine.find((o) => keyOf(o) === target);
    const h = Number(hours);
    if (!option) return setError("Choose the site or work order.");
    if (!date || date < inv.periodFrom || date > last) return setError("Choose a date inside the invoice period, not in the future.");
    if (hours.trim() === "" || !Number.isFinite(h) || h <= 0 || h > 24) return setError("Enter the hours worked (more than 0, up to 24).");
    setError(null);
    try {
      await add.mutateAsync({
        id: inv.id,
        input: { role, siteId: option.siteId, workOrderId: option.workOrderId, date, minutes: Math.round(h * 60), note: note.trim() || undefined },
      });
      onClose();
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }

  return (
    <div className="rounded-xl border border-grey-200 bg-grey-50 p-3">
      <p className="mb-2 text-xs text-grey-600">
        {inv.can.onBehalf
          ? `Add a day ${inv.personName} worked without a check-in. Because you add it, it counts as accepted.`
          : "Add a day you worked but didn't check in. It is marked for review, and management accepts or declines it."}
      </p>
      <div className="flex flex-wrap items-end gap-2">
        <label className="flex min-w-56 flex-1 flex-col gap-1 text-xs text-grey-600">
          Site or work order
          <select className={input} value={target} onChange={(e) => setTarget(e.target.value)} disabled={options.isLoading}>
            <option value="">{options.isLoading ? "Loading…" : mine.length === 0 ? "No assigned sites" : "Choose…"}</option>
            {mine.map((o) => <option key={`${keyOf(o)}-${o.from ?? ""}`} value={keyOf(o)}>{o.title}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs text-grey-600">
          Date
          <DateInput aria-label="Date worked" className={`${input} w-36`} value={date} min={inv.periodFrom} max={last} onValueChange={setDate} />
        </label>
        <label className="flex flex-col gap-1 text-xs text-grey-600">
          Hours
          <input type="number" min={0.25} max={24} step="0.25" className={`${input} w-24`} value={hours} onChange={(e) => setHours(e.target.value)} />
        </label>
        <label className="flex min-w-48 flex-1 flex-col gap-1 text-xs text-grey-600">
          Note (optional)
          <input className={input} value={note} maxLength={500} placeholder="e.g. My phone was flat" onChange={(e) => setNote(e.target.value)} />
        </label>
        <button type="button" disabled={add.isPending} onClick={() => void save()}
          className="h-9 rounded-full bg-primary px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
          {add.isPending ? "Adding…" : "Add day"}
        </button>
        <button type="button" onClick={onClose} className="h-9 rounded-full border border-grey-300 px-4 text-sm font-semibold text-ink hover:bg-grey-100">Cancel</button>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-error">{error}</p>}
    </div>
  );
}

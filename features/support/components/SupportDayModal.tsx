"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, MessageSquareText } from "lucide-react";
import { Modal } from "@/components/shared/Modal";
import { TemporaryBadge } from "@/features/support/components/supportUi";
import { useApproveSupportDay, useSupportDay } from "@/features/support/hooks/useSupport";
import { supportPlace, type SupportDay, type SupportDayKey } from "@/features/support/schemas/support.schema";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { formatDate } from "@/lib/utils/format";

const hours = (minutes: number) => (minutes / 60).toFixed(2);
const box = "h-10 w-24 rounded-lg border border-grey-300 px-2 text-right text-sm outline-none focus:border-primary";

/** Approve everyone's final hours for a day support cleaners worked, with the reason in view. */
export function SupportDayModal({ day, onClose }: { day: SupportDayKey; onClose: () => void }) {
  const query = useSupportDay(day);
  const data = query.data;
  const title = data?.fixedPrice ? "Approve support shares" : "Approve support day";
  return (
    <Modal open onClose={onClose} title={title}>
      {query.isLoading ? (
        <p className="py-6 text-center text-sm text-grey-500">Loading…</p>
      ) : !data ? (
        <p role="alert" className="rounded-lg bg-error/10 px-3 py-2 text-sm text-error">{getErrorMessage(query.error)}</p>
      ) : (
        <DayForm key={JSON.stringify(data.rows)} data={data} day={day} onClose={onClose} />
      )}
    </Modal>
  );
}

function DayForm({ data, day, onClose }: { data: SupportDay; day: SupportDayKey; onClose: () => void }) {
  const approve = useApproveSupportDay();
  const [values, setValues] = useState<Record<string, { hours: string; amount: string }>>(() =>
    Object.fromEntries(data.rows.map((r) => [r.id, { hours: hours(r.minutes), amount: r.amount == null ? "" : r.amount.toFixed(2) }])));
  const [error, setError] = useState<string | null>(null);
  const editable = data.rows.filter((r) => !r.invoiced && !r.own);
  const shared = data.rows.reduce((sum, r) => sum + (Number(values[r.id]?.amount) || 0), 0);
  const set = (id: string, patch: Partial<{ hours: string; amount: string }>) =>
    setValues((v) => ({ ...v, [id]: { ...v[id]!, ...patch } }));

  async function submit() {
    setError(null);
    const rows: { id: string; minutes?: number; amount?: number }[] = [];
    for (const r of editable) {
      const v = values[r.id]!;
      const h = Number(v.hours);
      const amount = v.amount.trim() === "" ? undefined : Number(v.amount);
      if (!data.fixedPrice && (v.hours.trim() === "" || !Number.isFinite(h) || h < 0 || h > 24)) {
        return setError(`Enter ${r.name}'s hours, between 0 and 24.`);
      }
      const payNeeded = data.fixedPrice || (r.needsAmount && h > 0);
      if ((payNeeded && amount === undefined) || (amount !== undefined && (!Number.isFinite(amount) || amount < 0))) {
        return setError(`Enter ${r.name}'s pay.`);
      }
      rows.push({ id: r.id, minutes: data.fixedPrice ? undefined : Math.round(h * 60), amount: r.needsAmount ? amount : undefined });
    }
    try {
      await approve.mutateAsync({ ...day, rows });
      onClose();
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm font-medium text-on-surface">
        {supportPlace(data)}
        {data.date && <span className="font-normal text-grey-600"> · {formatDate(data.date, { weekday: "short", day: "numeric", month: "short", year: "numeric" })}</span>}
      </p>
      {data.notes.map((n) => (
        <p key={n} className="flex items-start gap-2 rounded-xl bg-violet-50 px-3 py-2.5 text-sm text-violet-900">
          <MessageSquareText size={16} className="mt-0.5 shrink-0" aria-hidden /> <span className="min-w-0 break-words">{n}</span>
        </p>
      ))}

      <ul className="flex flex-col divide-y divide-grey-100 rounded-xl border border-grey-200">
        {data.rows.map((r) => {
          const locked = r.invoiced || r.own;
          const v = values[r.id]!;
          return (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-3 py-3">
              <div className="min-w-0 flex-1 basis-40">
                <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-on-surface">
                  <span className="min-w-0 break-words">{r.name}</span>
                  {r.helper && <TemporaryBadge />}
                </p>
                <p className="text-xs text-grey-600">
                  {r.workedMinutes > 0 ? `Worked ${hours(r.workedMinutes)} h` : "Did not check in"}
                  {r.invoiced ? " · on an approved invoice" : r.own ? " · another manager approves your hours" : ""}
                </p>
                {r.claimedMinutes != null && (
                  <p className="text-xs font-medium text-status-pending">Asks for {hours(r.claimedMinutes)} h on their invoice</p>
                )}
              </div>
              <div className="flex items-end gap-3">
                {!data.fixedPrice && (
                  <label className="flex flex-col gap-0.5 text-[11px] text-grey-600">
                    Final hours
                    <input type="number" inputMode="decimal" min={0} max={24} step="0.25" disabled={locked} value={v.hours}
                      onChange={(e) => set(r.id, { hours: e.target.value })} aria-label={`Final hours for ${r.name}`} className={`${box} disabled:bg-grey-50`} />
                  </label>
                )}
                {r.needsAmount && (
                  <label className="flex flex-col gap-0.5 text-[11px] text-grey-600">
                    Pay ($)
                    <input type="number" inputMode="decimal" min={0} step="0.01" disabled={locked} value={v.amount}
                      onChange={(e) => set(r.id, { amount: e.target.value })} aria-label={`Pay for ${r.name}`} className={`${box} disabled:bg-grey-50`} />
                  </label>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      {data.fixedPrice && data.allocated != null && (
        <p className={shared > data.allocated + 0.001 ? "text-sm font-medium text-error" : "text-sm text-grey-600"}>
          Shared ${shared.toFixed(2)} of the ${data.allocated.toFixed(2)} for this work order.
        </p>
      )}
      {!data.fixedPrice && data.rows.some((r) => r.needsAmount) && (
        <p className="text-xs text-grey-600">This site isn&apos;t paid by the hour, so set what the support cleaner earns for the day.</p>
      )}
      {error && <p role="alert" className="rounded-lg bg-error/10 px-3 py-2 text-sm text-error">{error}</p>}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} className="h-11 rounded-full border border-grey-300 px-5 text-sm font-medium text-on-surface hover:bg-grey-50">Close</button>
        {editable.length > 0 && (
          <button type="button" onClick={submit} disabled={approve.isPending}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-success px-5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
            {approve.isPending ? <Loader2 size={16} className="animate-spin" /> : <CheckCircle2 size={16} aria-hidden />}
            {data.approved ? "Save changes" : "Approve for everyone"}
          </button>
        )}
      </div>
    </div>
  );
}

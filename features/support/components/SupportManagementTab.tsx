"use client";

import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { SupportDayModal } from "@/features/support/components/SupportDayModal";
import { SupportStatusPill, supportDates } from "@/features/support/components/supportUi";
import { useCancelSupport, usePendingSupportDays, useSupportRequests } from "@/features/support/hooks/useSupport";
import { supportPlace, type SupportDayKey, type SupportRequest } from "@/features/support/schemas/support.schema";
import { ConfirmDialog } from "@/features/user-management/components/ConfirmDialog";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";

const FILTERS = [
  { key: "OPEN", label: "Active & upcoming" },
  { key: "ENDED", label: "Ended" },
  { key: "CANCELLED", label: "Cancelled" },
  { key: "ALL", label: "All" },
] as const;
type Filter = (typeof FILTERS)[number]["key"];

interface SupportManagementTabProps {
  /** Management approves support days; supervisors only follow the requests at their sites. */
  canApprove: boolean;
  /** Opened from a notification. */
  highlightId?: string | null;
  openDay?: SupportDayKey | null;
  onDayClosed?: () => void;
}

export function SupportManagementTab({ canApprove, highlightId, openDay, onDayClosed }: SupportManagementTabProps) {
  const requests = useSupportRequests();
  const pending = usePendingSupportDays(canApprove);
  const cancel = useCancelSupport();
  const [filter, setFilter] = useState<Filter>("OPEN");
  const [picked, setPicked] = useState<SupportDayKey | null>(null);
  const [cancelling, setCancelling] = useState<SupportRequest | null>(null);
  const [error, setError] = useState<string | null>(null);

  const all = requests.data ?? [];
  const rows = all.filter((r) => r.id === highlightId || filter === "ALL"
    || (filter === "OPEN" ? r.status === "ACTIVE" || r.status === "UPCOMING" : r.status === filter));
  // The request a notification was about comes first.
  const ordered = [...rows].sort((a, b) => Number(b.id === highlightId) - Number(a.id === highlightId));
  const day = canApprove ? picked ?? openDay ?? null : null;

  async function confirmCancel() {
    if (!cancelling) return;
    setError(null);
    try {
      await cancel.mutateAsync(cancelling.id);
    } catch (e) {
      setError(getErrorMessage(e));
    }
    setCancelling(null);
  }

  return (
    <div className="flex flex-col gap-6">
      {canApprove && (
        <section aria-labelledby="support-days-heading">
          <h2 id="support-days-heading" className="mb-1 text-base font-semibold text-on-surface">
            Days to approve{pending.data && pending.data.length > 0 ? ` (${pending.data.length})` : ""}
          </h2>
          <p className="mb-3 text-sm text-grey-600">Support cleaners worked these days. Approve the hours once and everyone&apos;s invoice is updated.</p>
          {pending.isLoading ? (
            <p className="text-sm text-grey-500">Loading…</p>
          ) : pending.isError ? (
            <p role="alert" className="text-sm text-error">{getErrorMessage(pending.error)}</p>
          ) : pending.data!.length === 0 ? (
            <p className="rounded-xl bg-white px-4 py-4 text-sm text-grey-500 shadow-sm">Nothing waiting for approval.</p>
          ) : (
            <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {pending.data!.map((d) => (
                <li key={`${d.workOrderId ?? d.siteId}|${d.date}`}>
                  <button type="button" onClick={() => setPicked({ siteId: d.workOrderId ? null : d.siteId, workOrderId: d.workOrderId, date: d.date })}
                    className="flex h-full w-full items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-white p-4 text-left shadow-sm transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                    <span className="min-w-0">
                      <span className="block break-words text-sm font-semibold text-on-surface">{supportPlace(d)}</span>
                      <span className="block text-xs text-grey-600">
                        {d.date ? formatDate(d.date, { weekday: "short", day: "numeric", month: "short" }) : "Fixed price, whole work order"}
                        {" · "}{d.rows.map((r) => r.name).join(", ")}
                      </span>
                      {d.notes[0] && <span className="mt-1 line-clamp-2 text-xs text-grey-700">{d.notes[0]}</span>}
                    </span>
                    <ChevronRight size={18} className="shrink-0 text-grey-400" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      <section aria-labelledby="support-requests-heading">
        <h2 id="support-requests-heading" className="mb-3 text-base font-semibold text-on-surface">Support requests</h2>
        <div role="group" aria-label="Filter requests" className="mb-3 flex flex-wrap gap-2">
          {FILTERS.map((f) => (
            <button key={f.key} type="button" aria-pressed={filter === f.key} onClick={() => setFilter(f.key)}
              className={cn("min-h-9 rounded-full px-3.5 text-xs font-semibold",
                filter === f.key ? "bg-primary text-white" : "border border-grey-300 bg-white text-grey-700 hover:bg-grey-50")}>
              {f.label}
            </button>
          ))}
        </div>
        {error && <p role="alert" className="mb-3 rounded-lg bg-error/10 px-3 py-2 text-sm text-error">{error}</p>}
        {requests.isLoading ? (
          <p className="text-sm text-grey-500">Loading…</p>
        ) : requests.isError ? (
          <p role="alert" className="text-sm text-error">{getErrorMessage(requests.error)}</p>
        ) : ordered.length === 0 ? (
          <p className="rounded-xl bg-white px-4 py-6 text-center text-sm text-grey-500 shadow-sm">No support requests here.</p>
        ) : (
          <ul className="grid gap-3 lg:grid-cols-2">
            {ordered.map((r) => (
              <li key={r.id} className={cn("flex flex-col gap-2 rounded-2xl bg-white p-4 shadow-sm", r.id === highlightId && "ring-2 ring-primary")}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-semibold text-on-surface">{supportPlace(r)}</p>
                    <p className="text-xs text-grey-600">{supportDates(r.startDate, r.endDate)} · asked by {r.requesterName}</p>
                  </div>
                  <SupportStatusPill status={r.status} />
                </div>
                <p className="break-words text-sm text-grey-700">{r.reason}</p>
                <ul className="flex flex-col gap-1.5 border-t border-grey-100 pt-2">
                  {r.cleaners.map((c) => (
                    <li key={c.id} className="flex flex-wrap items-center gap-2 text-sm text-on-surface">
                      <span className="min-w-0 break-words">{c.name}</span>
                      <SupportStatusPill status={c.status} />
                      {c.note && <span className="min-w-0 break-words text-xs text-grey-500">{c.note}</span>}
                    </li>
                  ))}
                </ul>
                {r.canCancel && (
                  <button type="button" onClick={() => setCancelling(r)}
                    className="min-h-9 self-start rounded-full border border-error/40 px-3.5 text-xs font-semibold text-error hover:bg-error/5">
                    Cancel support
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      {day && <SupportDayModal day={day} onClose={() => { if (picked) setPicked(null); else onDayClosed?.(); }} />}
      <ConfirmDialog
        open={cancelling !== null}
        title="Cancel this support?"
        description="The support cleaners and the cleaner who asked are told, and access to the site ends. Hours already worked are kept."
        confirmLabel="Cancel support"
        isPending={cancel.isPending}
        onConfirm={confirmCancel}
        onClose={() => setCancelling(null)}
      />
    </div>
  );
}

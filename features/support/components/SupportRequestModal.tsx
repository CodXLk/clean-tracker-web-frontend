"use client";

import { useMemo, useState } from "react";
import { Check, Loader2, Search } from "lucide-react";
import { DateInput } from "@/components/shared/DateInput";
import { Modal } from "@/components/shared/Modal";
import { useCreateSupport, useSupportCandidates, useSupportOptions } from "@/features/support/hooks/useSupport";
import { MAX_SUPPORT_DAYS, addDays, supportPlace, type SupportOption } from "@/features/support/schemas/support.schema";
import { toLocalDateString } from "@/features/tasks/lib/task-utils";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { cn } from "@/lib/utils/cn";

const field = "h-11 w-full rounded-xl border border-grey-300 bg-white px-3 text-sm outline-none focus:border-primary";
const optionKey = (o: SupportOption) => `${o.siteId}|${o.workOrderId ?? ""}`;

/** Ask colleagues for help: site, dates, who, why. */
export function SupportRequestModal({ onClose }: { onClose: () => void }) {
  const options = useSupportOptions();
  const create = useCreateSupport();
  const [siteKey, setSiteKey] = useState("");
  const [pickedFrom, setFrom] = useState("");
  const [pickedTo, setTo] = useState("");
  const [chosen, setChosen] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  const sites = options.data ?? [];
  const site = sites.find((o) => optionKey(o) === siteKey) ?? (sites.length === 1 ? sites[0] : undefined);
  // Dates follow the site's calendar: a device in another timezone can be a day behind it.
  const today = site?.today ?? toLocalDateString(new Date());
  const from = pickedFrom > today ? pickedFrom : today;
  const lastDay = addDays(from, MAX_SUPPORT_DAYS - 1);
  const to = pickedTo < from ? from : pickedTo > lastDay ? lastDay : pickedTo;
  const candidates = useSupportCandidates({ siteId: site?.siteId, workOrderId: site?.workOrderId, from, to });
  const people = useMemo(() => {
    const q = search.trim().toLowerCase();
    return (candidates.data ?? []).filter((c) => !q || c.name.toLowerCase().includes(q));
  }, [candidates.data, search]);
  // Changing the site or dates can rule someone out: only people who can still help are sent.
  const selected = chosen.filter((id) => candidates.data?.some((c) => c.cleanerId === id && c.eligible));

  async function submit() {
    setError(null);
    if (!site) return setError("Choose the site you need support at.");
    if (selected.length === 0) return setError("Choose at least one cleaner.");
    if (!reason.trim()) return setError("Say why you need support.");
    try {
      await create.mutateAsync({
        siteId: site.siteId, workOrderId: site.workOrderId ?? null, startDate: from, endDate: to,
        reason: reason.trim(), cleanerIds: selected,
      });
      onClose();
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }

  return (
    <Modal open onClose={onClose} title="Request support">
      <div className="flex flex-col gap-4">
        {options.isLoading ? (
          <p className="text-sm text-grey-500">Loading your sites…</p>
        ) : options.isError ? (
          <p role="alert" className="text-sm text-error">{getErrorMessage(options.error)}</p>
        ) : sites.length === 0 ? (
          <p className="rounded-xl bg-grey-50 px-3 py-3 text-sm text-grey-600">
            You aren&apos;t assigned to a site or an open work order right now, so there is nothing to ask support for.
          </p>
        ) : (
          <>
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-grey-600">Site</span>
              <select value={site ? optionKey(site) : ""} onChange={(e) => setSiteKey(e.target.value)} className={field}>
                <option value="" disabled>Choose a site</option>
                {sites.map((o) => (
                  <option key={optionKey(o)} value={optionKey(o)}>{supportPlace(o)}</option>
                ))}
              </select>
            </label>

            <div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-grey-600">From</span>
                  <DateInput aria-label="From" value={from} min={today} onChange={(e) => setFrom(e.target.value)} className={field} />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-xs font-medium text-grey-600">To</span>
                  <DateInput aria-label="To" value={to} min={from} max={lastDay}
                    onChange={(e) => setTo(e.target.value)} className={field} />
                </div>
              </div>
              <p className="mt-1 text-xs text-grey-500">Up to 2 weeks. Use the same date twice for one day.</p>
              {site?.overnight && (
                <p className="mt-1 text-xs text-grey-600">
                  Overnight shift: choose the day the shift starts. After midnight, a shift still running counts as the day before.
                </p>
              )}
            </div>

            <fieldset className="flex min-w-0 flex-col gap-1.5">
              <legend className="mb-1 text-xs font-medium text-grey-600">
                Who can help?{selected.length > 0 ? ` (${selected.length} chosen)` : ""}
              </legend>
              {!site ? (
                <p className="rounded-xl bg-grey-50 px-3 py-3 text-sm text-grey-500">Choose a site first.</p>
              ) : candidates.isLoading ? (
                <p className="px-1 py-3 text-sm text-grey-500">Checking who is available…</p>
              ) : candidates.isError ? (
                <p role="alert" className="text-sm text-error">{getErrorMessage(candidates.error)}</p>
              ) : (
                <>
                  <div className="relative">
                    <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-grey-400" aria-hidden />
                    <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search cleaners" aria-label="Search cleaners"
                      className={cn(field, "pl-9")} />
                  </div>
                  <div className="max-h-56 overflow-y-auto rounded-xl border border-grey-200 p-1">
                    {people.length === 0 && <p className="px-2 py-3 text-sm text-grey-500">No cleaners found.</p>}
                    {people.map((c) => {
                      const on = selected.includes(c.cleanerId);
                      return (
                        <label key={c.cleanerId}
                          className={cn("flex min-h-11 items-center gap-3 rounded-lg px-2 py-1.5 text-sm has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary",
                            c.eligible ? "cursor-pointer hover:bg-grey-50" : "cursor-not-allowed text-grey-500", on && "bg-primary/10")}>
                          <input type="checkbox" className="sr-only" checked={on} disabled={!c.eligible}
                            onChange={() => setChosen(on ? selected.filter((id) => id !== c.cleanerId) : [...selected, c.cleanerId])} />
                          <span aria-hidden className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded border",
                            on ? "border-primary bg-primary text-white" : c.eligible ? "border-grey-400 bg-white" : "border-grey-200 bg-grey-100")}>
                            {on && <Check size={14} strokeWidth={3} />}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate">{c.name}</span>
                            {!c.eligible && c.reason && <span className="block text-xs first-letter:uppercase">{c.reason}</span>}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </>
              )}
            </fieldset>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-grey-600">Reason</span>
              <textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3} maxLength={500}
                placeholder="e.g. Deep clean before Friday's event"
                className="rounded-xl border border-grey-300 px-3 py-2 text-sm outline-none focus:border-primary" />
              <span className="text-xs text-grey-500">Your supervisor and management see this when they approve the hours.</span>
            </label>
          </>
        )}

        {error && <p role="alert" className="rounded-lg bg-error/10 px-3 py-2 text-sm text-error">{error}</p>}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button type="button" onClick={onClose} className="h-11 rounded-full border border-grey-300 px-5 text-sm font-medium text-on-surface hover:bg-grey-50">
            Cancel
          </button>
          {sites.length > 0 && (
            <button type="button" onClick={submit} disabled={create.isPending}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50">
              {create.isPending && <Loader2 size={16} className="animate-spin" />} Send request
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
}

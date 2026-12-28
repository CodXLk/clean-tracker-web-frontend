"use client";

import { Eye, Handshake } from "lucide-react";
import { InitialsAvatar } from "@/components/shared/InitialsAvatar";
import { SupportStatusPill, TemporaryBadge, supportDates } from "@/features/support/components/supportUi";
import { useSupportRequests } from "@/features/support/hooks/useSupport";

/** Cleaners temporarily at the site on top of its slots, with their dates. Hidden when there are none. */
export function SupportRosterGroup({ siteId, onView }: { siteId: string; onView: (cleanerId: string) => void }) {
  const { data } = useSupportRequests(siteId);
  const people = (data ?? [])
    .filter((r) => r.status === "ACTIVE" || r.status === "UPCOMING")
    .flatMap((r) => r.cleaners.filter((c) => c.status === "ACCEPTED" || c.status === "PENDING").map((c) => ({ r, c })));
  if (people.length === 0) return null;
  return (
    <div className="mb-5 rounded-xl border border-violet-200 bg-violet-50/40 p-3">
      <p className="mb-2 flex items-center gap-2 text-sm font-medium text-ink">
        <Handshake size={16} className="text-violet-700" aria-hidden /> Temporary support
      </p>
      <ul className="flex flex-wrap gap-2">
        {people.map(({ r, c }) => (
          <li key={c.id} title={r.reason} className="flex max-w-full items-center gap-2 rounded-2xl border border-violet-200 bg-white py-1.5 pl-1.5 pr-2">
            <InitialsAvatar name={c.name ?? ""} size={28} />
            <span className="min-w-0">
              <span className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-ink">
                <span className="min-w-0 break-words">{c.name}</span>
                {c.status === "ACCEPTED" ? <TemporaryBadge /> : <SupportStatusPill status={c.status} />}
              </span>
              <span className="block text-[11px] text-body-2">
                {supportDates(r.startDate, r.endDate)}{r.poId ? ` · PO ${r.poId}` : ""} · helping {r.requesterName}
              </span>
            </span>
            <button type="button" onClick={() => onView(c.cleanerId)} aria-label={`View ${c.name}'s schedule`} title="View schedule"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-body-2 hover:bg-line">
              <Eye size={14} aria-hidden />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

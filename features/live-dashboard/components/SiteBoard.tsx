"use client";

import { useId, useState } from "react";
import { AlertTriangle, ChevronDown, ChevronRight } from "lucide-react";
import {
  PERSON_DOT,
  boardBucket,
  boardOptions,
  boardSummary,
  cardTags,
  cleaningBadgeStatus,
  cleaningText,
  defaultFilter,
  inspectionBadgeStatus,
  inspectionText,
  type BoardFilter,
} from "@/features/live-dashboard/lib/siteBoard";
import { PERSON_STATUS_META, SITE_DAY_STATUS_META } from "@/features/live-dashboard/lib/siteDayStatus";
import type { SiteDay } from "@/features/live-dashboard/schemas/siteDay.schema";
import { cn } from "@/lib/utils/cn";
import { LiveDot } from "./SiteDayDetails";

const PAGE = 12;
const MAX_PEOPLE = 3;

interface SiteBoardProps {
  kind: "cleaning" | "inspection";
  /** Already in the order to show them. */
  days: SiteDay[];
  today: string;
  now: number;
  onOpen: (day: SiteDay) => void;
}

/** Today's sites as cards. Starts closed; opened, it shows the sites that need attention first. */
export function SiteBoard({ kind, days, today, now, onOpen }: SiteBoardProps) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [chosen, setChosen] = useState<BoardFilter | null>(null);
  const [limit, setLimit] = useState(PAGE);
  const options = boardOptions(kind, days);
  // Follows the day until someone chooses, and again when what they chose is no longer offered.
  const filter = chosen && options.some((o) => o.id === chosen) ? chosen : defaultFilter(options);
  const visible = filter === "all" ? days : days.filter((d) => boardBucket(kind, d) === filter);
  const summary = boardSummary(options);

  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center gap-3 rounded-xl bg-grey-50 px-4 py-3 text-left transition-colors hover:bg-grey-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <span className="min-w-0 flex-1 text-sm font-semibold text-on-surface">
          {open ? "Hide" : "Show"} {kind === "cleaning" ? "cleaning" : "inspection"} sites ({days.length})
        </span>
        <span className="text-sm text-grey-600">{summary}</span>
        <ChevronDown size={18} aria-hidden="true" className={cn("shrink-0 text-grey-600 transition-transform", open && "rotate-180")} />
      </button>

      <div id={id} hidden={!open}>
        {open && (
          <div className="flex flex-col gap-3 pt-4">
            <label className="flex flex-wrap items-center gap-2 text-sm text-grey-600">
              Show
              <select
                value={filter}
                onChange={(e) => {
                  setChosen(e.target.value as BoardFilter);
                  setLimit(PAGE);
                }}
                className="h-10 min-w-[220px] rounded-xl border border-grey-300 bg-white px-3 text-sm font-medium text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              >
                {options.map((o) => <option key={o.id} value={o.id}>{o.label} ({o.count})</option>)}
              </select>
            </label>
            {visible.length === 0 ? (
              <p className="rounded-xl border border-dashed border-grey-300 px-4 py-8 text-center text-sm text-grey-600">
                No sites with this status right now.
              </p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {visible.slice(0, limit).map((day) => (
                  <li key={`${day.siteId}_${day.date}`} className="flex min-w-0">
                    <SiteCard kind={kind} day={day} today={today} now={now} onOpen={() => onOpen(day)} />
                  </li>
                ))}
              </ul>
            )}
            {visible.length > limit && (
              <button
                type="button"
                onClick={() => setLimit((l) => l + PAGE)}
                className="self-center rounded-xl border border-grey-300 px-4 py-2 text-sm font-medium text-on-surface transition-colors hover:bg-grey-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Show more ({visible.length - limit} left)
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function SiteCard({ kind, day, today, now, onOpen }: Omit<SiteBoardProps, "days" | "onOpen"> & { day: SiteDay; onOpen: () => void }) {
  const status = kind === "cleaning" ? cleaningBadgeStatus(day) : inspectionBadgeStatus(day);
  const meta = SITE_DAY_STATUS_META[status];
  const text = kind === "cleaning" ? cleaningText(day, now) : inspectionText(day, now);
  const tags = cardTags(kind, day, today);
  const people = kind === "cleaning" ? day.cleaners : day.supervisors;
  const done = Math.min(day.completedTasks, day.totalTasks);
  return (
    <button
      type="button"
      onClick={onOpen}
      className="group flex w-full min-w-0 flex-col gap-3 rounded-xl border border-grey-200 bg-white p-4 text-left transition-colors hover:border-grey-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <span className="flex items-start justify-between gap-3">
        <span className="line-clamp-2 min-w-0 break-words text-base font-semibold leading-snug text-on-surface">{day.siteName}</span>
        <span title={meta.description} className={cn("inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium", meta.cls)}>
          {meta.live && <LiveDot />}
          {status === "SCHEDULED" || status === "INSPECTION_SCHEDULED" ? "Pending" : meta.short}
        </span>
      </span>

      <span>
        <span className={cn("flex items-start gap-1.5 text-sm font-medium", text.alert ? "text-red-700" : "text-on-surface")}>
          {text.alert && <AlertTriangle size={15} aria-hidden="true" className="mt-0.5 shrink-0" />}
          {text.headline}
        </span>
        {text.detail && <span className="mt-0.5 block text-xs text-grey-600">{text.detail}</span>}
        {text.problems.map((p) => <span key={p} className="mt-0.5 block text-xs font-medium text-red-700">{p}</span>)}
        {tags.length > 0 && <span className="mt-0.5 block text-xs text-grey-600">{tags.join(" · ")}</span>}
      </span>

      {kind === "cleaning" && day.totalTasks > 0 && (
        <span>
          <span className="block text-xs text-grey-600">{done} of {day.totalTasks} tasks done</span>
          <span aria-hidden="true" className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-grey-100">
            <span className="block h-full rounded-full bg-success" style={{ width: `${(done / day.totalTasks) * 100}%` }} />
          </span>
        </span>
      )}

      <span className="mt-auto flex flex-col gap-1.5 border-t border-grey-100 pt-3">
        {people.length === 0 && (
          <span className="text-sm text-grey-600">{kind === "cleaning" ? "No cleaner assigned" : "No supervisor yet"}</span>
        )}
        {people.slice(0, MAX_PEOPLE).map((p) => (
          <span key={p.id} className="flex items-center gap-2 text-sm">
            <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: PERSON_DOT[p.status] }} />
            <span className="min-w-0 flex-1 truncate text-on-surface">{p.name}</span>
            <span className="shrink-0 text-xs text-grey-600">{PERSON_STATUS_META[p.status].label}</span>
          </span>
        ))}
        <span className="flex items-center justify-between gap-2 pt-1 text-xs">
          <span className="text-grey-600">{people.length > MAX_PEOPLE ? `+${people.length - MAX_PEOPLE} more` : ""}</span>
          <span className="inline-flex items-center gap-0.5 font-medium text-ink group-hover:underline">
            View details <ChevronRight size={14} aria-hidden="true" />
          </span>
        </span>
      </span>
    </button>
  );
}

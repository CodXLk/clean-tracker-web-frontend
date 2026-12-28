"use client";

import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";

/** "12 Jan" or "12 Jan – 14 Jan". */
export function supportDates(from: string, to: string): string {
  const fmt = (d: string) => formatDate(d, { day: "numeric", month: "short" });
  return from === to ? fmt(from) : `${fmt(from)} – ${fmt(to)}`;
}

const TONES: Record<string, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  ACCEPTED: "bg-success/10 text-success",
  DECLINED: "bg-error/10 text-error",
  CANCELLED: "bg-grey-100 text-grey-600",
  ACTIVE: "bg-success/10 text-success",
  UPCOMING: "bg-sky-100 text-sky-800",
  ENDED: "bg-grey-100 text-grey-600",
};
const LABELS: Record<string, string> = {
  PENDING: "Waiting",
  ACCEPTED: "Accepted",
  DECLINED: "Declined",
  CANCELLED: "Cancelled",
  ACTIVE: "Active",
  UPCOMING: "Upcoming",
  ENDED: "Ended",
};

export function SupportStatusPill({ status, className }: { status: string; className?: string }) {
  return (
    <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold", TONES[status] ?? "bg-grey-100 text-grey-600", className)}>
      {LABELS[status] ?? status}
    </span>
  );
}

/** Marks a person or site that is only temporary (someone helping out). */
export function TemporaryBadge({ title, className }: { title?: string; className?: string }) {
  return (
    <span title={title} className={cn("shrink-0 rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-semibold text-violet-800", className)}>
      Temporary
    </span>
  );
}

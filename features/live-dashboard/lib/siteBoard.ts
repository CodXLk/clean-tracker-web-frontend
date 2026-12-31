import type { SiteDay, SiteDayPerson, SiteDayStatus } from "@/features/live-dashboard/schemas/siteDay.schema";
import {
  cleaningBucket,
  formatInstantOn,
  formatLocalTime,
  formatMinutes,
  formatWindow,
  inspectionBucket,
  isLateStart,
  minutesSince,
  openPause,
  weekdayShort,
  type CleaningBucket,
} from "@/features/live-dashboard/lib/siteDayStatus";

// What the overview's site cards show, shared by the website and the mobile app.

export type BoardFilter = CleaningBucket | "all";

export interface BoardOption {
  id: BoardFilter;
  label: string;
  count: number;
}

const LABELS: Record<CleaningBucket, string> = {
  pending: "Pending",
  inProgress: "In progress",
  incomplete: "Checked out, tasks left",
  completed: "Completed",
};

export function boardBucket(kind: "cleaning" | "inspection", day: SiteDay): CleaningBucket {
  return kind === "cleaning" ? cleaningBucket(day) : inspectionBucket(day);
}

/** The statuses to choose from, the one needing attention first. */
export function boardOptions(kind: "cleaning" | "inspection", days: SiteDay[]): BoardOption[] {
  const counts: Record<CleaningBucket, number> = { pending: 0, inProgress: 0, incomplete: 0, completed: 0 };
  for (const d of days) counts[boardBucket(kind, d)] += 1;
  const ids = (Object.keys(LABELS) as CleaningBucket[]).filter((id) => id !== "incomplete" || counts.incomplete > 0);
  return [...ids.map((id) => ({ id, label: LABELS[id], count: counts[id] })), { id: "all", label: "All sites", count: days.length }];
}

/** Pending sites while there are any, then the ones in progress, then the ones left unfinished, then the completed ones. */
export function defaultFilter(options: BoardOption[]): BoardFilter {
  return options.find((o) => o.id !== "all" && o.count > 0)?.id ?? "all";
}

/** What the closed list says: "3 pending", or "All completed". */
export function boardSummary(options: BoardOption[]): string {
  const id = defaultFilter(options);
  const option = options.find((o) => o.id === id);
  if (!option || id === "all") return "";
  if (id === "completed") return "All completed";
  return id === "incomplete" ? `${option.count} with tasks left` : `${option.count} ${option.label.toLowerCase()}`;
}

/** Badge for a cleaning card: the cleaning state, then the workflow once cleaning is done. */
export function cleaningBadgeStatus(day: SiteDay): SiteDayStatus {
  switch (day.cleaningStatus) {
    case "IN_PROGRESS": return "CLEANING_IN_PROGRESS";
    case "PAUSED": return "CLEANING_PAUSED";
    case "INCOMPLETE": return "CLEANING_INCOMPLETE";
    case "SKIPPED": return "CLEANING_SKIPPED";
    case "CARRIED_OVER": return "CARRIED_OVER";
    case "COMPLETED":
      return day.status === "COMPLETED" || day.status === "INSPECTION_IN_PROGRESS" || day.status === "INSPECTION_PAUSED"
        ? day.status
        : "PENDING_INSPECTION";
    default: return "SCHEDULED";
  }
}

export function inspectionBadgeStatus(day: SiteDay): SiteDayStatus {
  switch (day.inspectionStatus) {
    case "IN_PROGRESS": return "INSPECTION_IN_PROGRESS";
    case "PAUSED": return "INSPECTION_PAUSED";
    case "COMPLETED": return "COMPLETED";
    case "SKIPPED": return "INSPECTION_SKIPPED";
    default: return "INSPECTION_SCHEDULED";
  }
}

export function cleaningOrder(day: SiteDay, now: number): number {
  switch (day.cleaningStatus) {
    case "PAUSED": return 0;
    case "IN_PROGRESS": return 1;
    case "PENDING": return isLateStart(day, now) ? 2 : 3;
    case "INCOMPLETE": return 4;
    default: return 5;
  }
}

export interface CardText {
  /** The one thing to know about the site right now. */
  headline: string;
  /** The headline needs someone's attention. */
  alert: boolean;
  /** Smaller, e.g. the planned time. */
  detail: string | null;
  /** Things that went wrong with check-outs. */
  problems: string[];
}

function pausedText(people: SiteDayPerson[], day: SiteDay, now: number): string {
  const at = people.map(openPause).find(Boolean);
  return at ? `Paused at ${formatInstantOn(at, day.timezone, day.date)}, ${formatMinutes(minutesSince(at, now))} ago` : "Paused";
}

function problems(people: SiteDayPerson[]): string[] {
  return people.flatMap((p) => [
    ...(p.forgotCheckout ? [`${p.name} forgot to check out`] : []),
    ...(p.forcedCheckout ? [`${p.name} left with tasks or time remaining`] : []),
  ]);
}

/** "9:05 AM to 11:30 AM", or only the start while someone is still there. */
function visitText(from: string | null | undefined, to: string | null | undefined, day: SiteDay): string | null {
  if (!from) return null;
  const start = formatInstantOn(from, day.timezone, day.date);
  return to ? `${start} to ${formatInstantOn(to, day.timezone, day.date)}` : start;
}

export function cleaningText(day: SiteDay, now: number): CardText {
  const visit = visitText(day.firstCheckInAt, day.lastCheckOutAt, day);
  const planned = day.expectedStart
    ? `Planned ${formatWindow(day.expectedStart, day.expectedEnd)}${
        day.shiftMoved && day.originalStart ? `, moved from ${formatLocalTime(day.originalStart)}` : ""
      }`
    : null;
  const base = { alert: false, detail: planned, problems: problems(day.cleaners) };
  switch (day.cleaningStatus) {
    case "IN_PROGRESS":
      return { ...base, headline: visit ? `Cleaning since ${formatInstantOn(day.firstCheckInAt, day.timezone, day.date)}` : "Cleaning now" };
    case "PAUSED":
      return { ...base, headline: pausedText(day.cleaners, day, now), alert: true };
    case "INCOMPLETE": {
      const left = day.totalTasks - day.completedTasks;
      return { ...base, headline: left > 0 ? `Checked out with ${left} ${left === 1 ? "task" : "tasks"} left` : "Checked out with tasks left", alert: true };
    }
    case "COMPLETED":
      return { ...base, headline: visit ? `Cleaned ${visit}` : "Cleaned" };
    case "SKIPPED":
      return { ...base, headline: "Nobody checked in", alert: true };
    case "CARRIED_OVER":
      return { ...base, headline: day.carriedTo ? `Moved to ${weekdayShort(day.carriedTo)}` : "Moved to another day" };
    default:
      if (isLateStart(day, now)) {
        return { ...base, headline: `${formatMinutes(minutesSince(day.expectedStartAt, now))} late, nobody has checked in`, alert: true };
      }
      return { ...base, headline: day.expectedStart ? `Starts at ${formatLocalTime(day.expectedStart)}` : "Not started yet" };
  }
}

export function inspectionText(day: SiteDay, now: number): CardText {
  const sessions = day.supervisors.flatMap((p) => p.sessions);
  const ins = sessions.map((s) => s.checkInAt).filter((x): x is string => Boolean(x)).sort();
  const outs = sessions.map((s) => s.checkOutAt).filter((x): x is string => Boolean(x)).sort();
  const visit = visitText(ins[0], sessions.some((s) => !s.checkOutAt) ? null : outs[outs.length - 1], day);
  const cleaning = !day.cleaningScheduled
    ? "No cleaning today"
    : { NONE: "No cleaning today", PENDING: "Cleaning hasn't started", IN_PROGRESS: "Cleaning is in progress", PAUSED: "Cleaning is paused",
        INCOMPLETE: "Cleaners left tasks undone", COMPLETED: "Cleaning is done", SKIPPED: "Cleaning was skipped", CARRIED_OVER: "Cleaning moved to another day",
      }[day.cleaningStatus];
  const base = { alert: false, detail: cleaning, problems: problems(day.supervisors) };
  switch (day.inspectionStatus) {
    case "IN_PROGRESS":
      return { ...base, headline: ins[0] ? `Inspecting since ${formatInstantOn(ins[0], day.timezone, day.date)}` : "Inspecting now" };
    case "PAUSED":
      return { ...base, headline: pausedText(day.supervisors, day, now), alert: true };
    case "COMPLETED":
      return { ...base, headline: visit ? `Inspected ${visit}` : "Inspected" };
    case "SKIPPED":
      return { ...base, headline: "The inspection wasn't done", alert: true };
    default:
      return { ...base, headline: day.supervisors.length > 0 ? "Waiting for the supervisor to check in" : "Waiting for a supervisor" };
  }
}

/** Small labels for unusual days. */
export function cardTags(kind: "cleaning" | "inspection", day: SiteDay, today: string): string[] {
  return [
    ...(day.workOrderSite ? ["Work order"] : []),
    ...(day.date !== today ? [`Shift from ${weekdayShort(day.date)}`] : []),
    ...(kind === "cleaning" && day.carriedFrom ? [`Includes ${weekdayShort(day.carriedFrom)}'s tasks`] : []),
    ...(kind === "inspection" && !day.inspectionScheduled ? ["Unscheduled visit"] : []),
  ];
}

export const PERSON_DOT: Record<SiteDayPerson["status"], string> = {
  PENDING: "#94A3B8",
  IN_PROGRESS: "#F59E0B",
  PAUSED: "#F97316",
  DONE: "#00A63E",
  SKIPPED: "#DC2626",
};

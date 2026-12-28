"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { SeeLocationButton } from "@/components/maps/SeeLocationButton";
import { MapPin, MapPinOff, Nfc, Check, AlertTriangle, LocateFixed, X, Clock, Info } from "lucide-react";
import { SlideButton } from "@/components/shared/SlideButton";
import { SearchableSelect } from "@/features/user-management/components/SearchableSelect";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { ModalPortal } from "@/components/shared/ModalPortal";
import { isNfcSupported, readNfcTag } from "@/lib/nfc";
import { getCurrentPosition, distanceMeters } from "@/lib/geolocation";
import { TemporaryBadge, supportDates } from "@/features/support/components/supportUi";
import { cn } from "@/lib/utils/cn";
import { acquireCheckInPayload as acquirePayload } from "@/features/attendance/lib/acquireCheckInPayload";
import { forcedCheckoutDetails } from "@/features/attendance/lib/forcedCheckout";
import { useCheckIn, useCheckOut, useAttendanceHeartbeat, isGeofenceTracked } from "@/features/attendance/hooks/useAttendance";
import { useMyTasks } from "@/features/tasks/hooks/useTasks";
import { useComplaints } from "@/features/complaints/hooks/useComplaints";
import { useMe } from "@/features/auth/hooks/useMe";
import { CriticalTaskAckModal } from "@/features/attendance/components/CriticalTaskAckModal";
import { MoveTrackingConfirm } from "@/features/attendance/components/MoveTrackingConfirm";
import { CriticalComplaintsBanner } from "@/features/complaints/components/CriticalComplaintsBanner";
import { toLocalDateString } from "@/features/tasks/lib/task-utils";
import { formatMinutes } from "@/features/attendance/hooks/useTimeSummary";
import type { TaskOccurrence } from "@/features/tasks/schemas/task.schema";
import type { CleanerSite } from "@/features/attendance/schemas/attendance.schema";
import { checkInEntries, inSessionContext, type CheckInEntry } from "@/features/attendance/lib/checkInEntries";
import { formatDate } from "@/lib/utils/format";

function formatTime(iso?: string | null, timeZone?: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    ...(timeZone ? { timeZone } : {}),
  });
}

/** "h:mm a" in the site's time zone. */
function formatSiteTime(iso: string | null | undefined, timeZone?: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    ...(timeZone ? { timeZone } : {}),
  });
}

// Backend shift times arrive as "HH:mm:ss" — trim to "HH:mm" for display.
function formatShiftTime(t: string): string {
  return t.slice(0, 5);
}

function getMessage(error: unknown, fallback: string): string {
  if (error && typeof error === "object" && "response" in error) {
    const data = (error as { response?: { data?: { message?: string } } }).response?.data;
    if (data?.message) return data.message;
  }
  if (error instanceof Error) return error.message;
  return fallback;
}

interface ForcePrompt {
  site: CheckInEntry;
  tasks: TaskOccurrence[];
  serverMessage?: string;
  noteRequired: boolean;
  awayFromSite?: boolean;
  resume?: boolean;
}

interface CheckInPanelProps {
  sites: CleanerSite[];
  isLoading: boolean;
}

export function CheckInPanel({ sites, isLoading }: CheckInPanelProps) {
  const router = useRouter();
  const checkIn = useCheckIn();
  const checkOut = useCheckOut();
  // 15-min location heartbeat while checked in (auto-pauses server-side if off-site).
  useAttendanceHeartbeat(sites);
  const today = toLocalDateString(new Date());
  const { data: todayTasks = [] } = useMyTasks(today);
  const { data: complaintsData } = useComplaints();
  // Completing complaints (and the checkout gate for them) is a cleaner-only obligation.
  const myRole = useMe().data?.role;
  const isCleaner = myRole === "CLEANER";
  const isSupervisor = myRole === "SUPERVISOR";

  // Per-site error message and a remount key to reset the slider after a failure.
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [resetKeys, setResetKeys] = useState<Record<string, number>>({});
  // Forced check-out prompt: unfinished tasks, leaving a mandatory period early, or away from the site
  // (`resume` = a paused session couldn't restart away from the site; cancelling keeps it paused).
  const [pendingPrompt, setPendingPrompt] = useState<ForcePrompt | null>(null);
  // HIGH-priority tasks shown right after a successful check-in for acknowledgement.
  const [criticalAck, setCriticalAck] = useState<
    { site: CheckInEntry; tasks: TaskOccurrence[] } | null
  >(null);
  // HIGH-priority tasks acknowledged (with completion status) before check-out.
  const [checkoutAck, setCheckoutAck] = useState<
    { site: CheckInEntry; tasks: TaskOccurrence[] } | null
  >(null);
  const [confirming, setConfirming] = useState(false);
  // Why the cleaner is forcing a check-out (required unless only the location forces it).
  const [forceNote, setForceNote] = useState("");
  // Not-mandatory site: leaving before the shift ends is allowed, but the cleaner is told first.
  const [earlyPrompt, setEarlyPrompt] = useState<{ site: CheckInEntry; endsAt: string } | null>(null);
  // Resuming a phone-tracked (GEOFENCE) session here moves tracking to this browser — confirm first.
  const [moveTrackingPrompt, setMoveTrackingPrompt] = useState<{ proceed: () => void } | null>(null);
  // NFC support is resolved after mount to avoid an SSR/hydration mismatch.
  const [nfcSupported, setNfcSupported] = useState(false);
  const [scanning, setScanning] = useState(false);
  useEffect(() => {
    setNfcSupported(isNfcSupported());
  }, []);

  // Each work order is its own "PO site" next to the site's general cleaning.
  const entries = useMemo(() => checkInEntries(sites), [sites]);
  const checkedInSiteId = entries.find((s) => s.status === "CHECKED_IN")?.entryKey ?? null;

  // Whether a task belongs to an entry: its PO's tasks, or the site's general tasks.
  const taskInEntry = (t: TaskOccurrence, e: CheckInEntry) =>
    t.siteId === e.siteId &&
    inSessionContext(t, { siteId: e.siteId, poId: e.contextPoId, workOrderSite: e.workOrderSite && !e.contextPoId });

  // Supervisors can check in to any site they're assigned to on any day (site visits/inspections
  // aren't bound to a schedule), so they see every assigned site. Cleaners only see sites that
  // actually have work for them today, plus sites they are helping at (the server limits those to the accepted dates).
  const visibleSites = isSupervisor
    ? entries
    : entries.filter(
        (e) => !!e.support || e.status === "CHECKED_IN" || e.status === "PAUSED" || todayTasks.some((t) => taskInEntry(t, e)),
      );

  // Which of the cleaner's visible sites this single card/slider acts on. Defaults to
  // the checked-in site, but the cleaner can switch via the selector when they have more
  // than one.
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(null);
  const [siteTouched, setSiteTouched] = useState(false);
  // When location resolves a matching site, pin to it until the user manually changes sites.
  const [geoResolved, setGeoResolved] = useState(false);

  // Schedule/time fallback used when location is unavailable: prefer a site whose shift window
  // currently allows check-in.
  const schedulePreferredSiteId = visibleSites.find((s) => s.checkInAllowed)?.entryKey ?? null;

  useEffect(() => {
    if (siteTouched || geoResolved) return;
    setSelectedSiteId(checkedInSiteId ?? schedulePreferredSiteId ?? visibleSites[0]?.entryKey ?? null);
  }, [checkedInSiteId, schedulePreferredSiteId, visibleSites, siteTouched, geoResolved]);

  // Location-first default (requirement 6): on load, compare the device location to each assigned
  // site's geofence and auto-select the nearest matching site. If location is denied/unavailable or
  // nothing matches, the schedule/time fallback above stays in effect.
  useEffect(() => {
    if (!isCleaner) return;
    if (siteTouched || geoResolved || checkedInSiteId) return;
    const candidates = visibleSites.filter(
      (s) => s.hasCoordinates && s.latitude != null && s.longitude != null,
    );
    if (candidates.length === 0) return;
    let cancelled = false;
    getCurrentPosition()
      .then((pos) => {
        if (cancelled || siteTouched) return;
        let best: CheckInEntry | null = null;
        let bestDist = Infinity;
        for (const s of candidates) {
          const dist = distanceMeters(pos.lat, pos.lng, s.latitude!, s.longitude!);
          const radius = s.geofenceRadiusMeters ?? 100;
          if (dist <= radius && dist < bestDist) {
            best = s;
            bestDist = dist;
          }
        }
        if (best) {
          setGeoResolved(true);
          setSelectedSiteId(best.entryKey);
        }
      })
      .catch(() => {
        // Location denied/unavailable — keep the schedule/time default.
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isCleaner, siteTouched, geoResolved, checkedInSiteId, visibleSites.length]);

  // Supervisors, and cleaners about to check out, get a location fix warmed up while the panel is open
  // (the nearest-site lookup above does it for cleaners checking in), so sliding reuses it instead of
  // waiting for a new GPS fix.
  const geoWarmedRef = useRef(false);
  useEffect(() => {
    if (geoWarmedRef.current || !myRole || (isCleaner && !checkedInSiteId)) return;
    if (!visibleSites.some((s) => s.hasCoordinates)) return;
    geoWarmedRef.current = true;
    getCurrentPosition().catch(() => {
      // Location unavailable — the slide will ask again.
    });
  }, [myRole, isCleaner, checkedInSiteId, visibleSites]);

  function bumpReset(key: string) {
    setResetKeys((prev) => ({ ...prev, [key]: (prev[key] ?? 0) + 1 }));
  }

  function pendingTasksFor(site: CheckInEntry): TaskOccurrence[] {
    return todayTasks.filter(
      (t) => taskInEntry(t, site) && t.status !== "COMPLETED" && t.status !== "CANCELLED",
    );
  }

  // Redo/complaint tasks the cleaner must clear this shift at the given site.
  function redoTasksFor(site: CheckInEntry): TaskOccurrence[] {
    return pendingTasksFor(site).filter((t) => t.isRedo);
  }

  // Open complaints the cleaner must complete (in the Complaints tab) before checking out.
  function openComplaintsFor(siteId: string) {
    if (!isCleaner) return [];
    return (complaintsData?.complaints ?? []).filter(
      (c) => c.siteId === siteId && c.status === "open",
    );
  }

  async function executeCheckout(site: CheckInEntry, force: boolean, note?: string, geoOnly = false) {
    setErrors((prev) => ({ ...prev, [site.entryKey]: "" }));
    const payload = await acquirePayload(site, { geoOnly });
    await checkOut.mutateAsync({ ...payload, force, acknowledgeIncomplete: force, ...(note ? { note } : {}) });
  }

  async function doCheckIn(site: CheckInEntry) {
    setErrors((prev) => ({ ...prev, [site.entryKey]: "" }));
    const payload = await acquirePayload(site);
    await checkIn.mutateAsync(
      site.contextWorkOrderId ? { ...payload, workOrderId: site.contextWorkOrderId } : payload,
    );
  }

  // HIGH-priority tasks assigned to this cleaner at the site that still need doing.
  function highTasksFor(site: CheckInEntry): TaskOccurrence[] {
    return todayTasks.filter(
      (t) =>
        taskInEntry(t, site) &&
        t.criticalLevel === "HIGH" &&
        t.status !== "CANCELLED" &&
        t.status !== "COMPLETED",
    );
  }

  // Every HIGH-priority task at the site (any type, any status) — for the checkout acknowledgement.
  function highAllFor(site: CheckInEntry): TaskOccurrence[] {
    return todayTasks.filter(
      (t) => taskInEntry(t, site) && t.criticalLevel === "HIGH" && t.status !== "CANCELLED",
    );
  }

  // After a successful check-in, surface the site's HIGH-priority tasks for acknowledgement, then
  // take the person to their work: cleaners to Tasks, supervisors to Inspections.
  function maybeShowCriticalAck(site: CheckInEntry) {
    const high = highTasksFor(site);
    if (high.length > 0) setCriticalAck({ site, tasks: high });
    else goToWork();
  }

  function goToWork() {
    if (isCleaner) router.push("/dashboard/tasks");
    else if (isSupervisor) router.push("/dashboard/inspections");
  }

  // The normal check-out flow after the HIGH-task acknowledgement: unfinished tasks need a forced
  // check-out (with a note); leaving before the shift ends on a non-mandatory site is allowed after
  // a heads-up; a mandatory site or being away from the site refuses (409) and it may be forced.
  async function finishCheckout(site: CheckInEntry) {
    const pending = pendingTasksFor(site);
    if (pending.length > 0) {
      openForcePrompt({ site, tasks: pending, noteRequired: true });
      bumpReset(site.entryKey);
      return;
    }
    const endsAt = site.sessionScheduledEndAt;
    if (!site.minimumWorkMandatory && endsAt && Date.now() < Date.parse(endsAt)) {
      setEarlyPrompt({ site, endsAt });
      bumpReset(site.entryKey);
      return;
    }
    await plainCheckout(site);
  }

  function openForcePrompt(prompt: ForcePrompt) {
    setForceNote("");
    setPendingPrompt(prompt);
  }

  // Check out without forcing; the server may still ask for a forced check-out (409).
  async function plainCheckout(site: CheckInEntry) {
    try {
      await executeCheckout(site, false);
    } catch (err) {
      const status = (err as { response?: { status?: number } })?.response?.status;
      const message = getMessage(err, "Check-out failed.");
      const details = forcedCheckoutDetails(err);
      if (details || status === 409 || /still to complete|force the check-out/i.test(message)) {
        openForcePrompt({
          site,
          tasks: [],
          serverMessage: message,
          noteRequired: details?.noteRequired ?? true,
          awayFromSite: details?.locationMismatch ?? false,
        });
        bumpReset(site.entryKey);
        return;
      }
      setErrors((prev) => ({ ...prev, [site.entryKey]: message }));
      bumpReset(site.entryKey);
    }
  }

  async function confirmEarlyCheckout() {
    if (!earlyPrompt) return;
    const { site } = earlyPrompt;
    setEarlyPrompt(null);
    await plainCheckout(site);
  }

  // Tap-to-scan NFC and check in automatically to whichever assigned site the tag belongs
  // to (the server validates the tag against each candidate site).
  function scanAndCheckIn() {
    // A scan can resume a paused phone-tracked session, which moves tracking here — confirm first.
    const resumesPhoneSession = visibleSites.some(
      (s) => s.nfcRegistered && s.status === "PAUSED" && isGeofenceTracked(s.trackingMode),
    );
    if (resumesPhoneSession) setMoveTrackingPrompt({ proceed: () => void scanAndCheckInConfirmed() });
    else void scanAndCheckInConfirmed();
  }

  async function scanAndCheckInConfirmed() {
    const current = visibleSites.find((s) => s.entryKey === selectedSiteId) ?? visibleSites[0];
    if (!current) return;
    setScanning(true);
    setErrors((prev) => ({ ...prev, [current.entryKey]: "" }));
    try {
      const uid = await readNfcTag();
      const candidates = visibleSites
        .filter((s) => s.nfcRegistered && s.status !== "CHECKED_IN")
        .sort((a, b) => (a.entryKey === current.entryKey ? -1 : b.entryKey === current.entryKey ? 1 : 0));
      let lastError: unknown = new Error("The scanned tag doesn't match any of your sites today.");
      for (const s of candidates) {
        try {
          await checkIn.mutateAsync({
            siteId: s.siteId,
            method: "NFC",
            nfcTagId: uid,
            ...(s.contextWorkOrderId ? { workOrderId: s.contextWorkOrderId } : {}),
          });
          maybeShowCriticalAck(s);
          return;
        } catch (e) {
          lastError = e;
          // Keep trying other sites only when this one simply didn't match the tag.
          if (!/does not match/i.test(getMessage(e, ""))) throw e;
        }
      }
      throw lastError;
    } catch (err) {
      setErrors((prev) => ({ ...prev, [current.entryKey]: getMessage(err, "NFC check-in failed.") }));
    } finally {
      setScanning(false);
    }
  }

  async function run(site: CheckInEntry, mode: "in" | "out") {
    if (mode === "in" && site.status === "PAUSED" && isGeofenceTracked(site.trackingMode)) {
      setMoveTrackingPrompt({ proceed: () => void runConfirmed(site, "in") });
      bumpReset(site.entryKey);
      return;
    }
    await runConfirmed(site, mode);
  }

  async function runConfirmed(site: CheckInEntry, mode: "in" | "out") {
    setErrors((prev) => ({ ...prev, [site.entryKey]: "" }));
    try {
      if (mode === "in") {
        await doCheckIn(site);
        maybeShowCriticalAck(site);
        return;
      }
      // Check-out: acknowledge the site's HIGH-priority tasks (all types) first, then run the
      // normal unfinished/early check-out flow.
      const highs = highAllFor(site);
      if (highs.length > 0) {
        setCheckoutAck({ site, tasks: highs });
        bumpReset(site.entryKey);
        return;
      }
      await finishCheckout(site);
    } catch (err) {
      // Restarting a paused session away from the site: offer a forced check-out, or stay paused.
      const details = mode === "in" ? forcedCheckoutDetails(err) : null;
      if (details?.action === "RESUME" && !details.checkoutBlocked) {
        openForcePrompt({
          site,
          tasks: [],
          serverMessage: getMessage(err, "You're away from the site."),
          noteRequired: details.noteRequired,
          awayFromSite: true,
          resume: true,
        });
        bumpReset(site.entryKey);
        return;
      }
      setErrors((prev) => ({
        ...prev,
        [site.entryKey]: getMessage(err, mode === "in" ? "Check-in failed." : "Check-out failed."),
      }));
      bumpReset(site.entryKey);
    }
  }

  async function confirmPendingCheckout() {
    if (!pendingPrompt) return;
    const note = forceNote.trim();
    if (pendingPrompt.noteRequired && !note) return;
    const { site } = pendingPrompt;
    setConfirming(true);
    try {
      await executeCheckout(site, true, note || undefined, pendingPrompt.awayFromSite);
      setPendingPrompt(null);
      setForceNote("");
    } catch (err) {
      const message = getMessage(err, "Check-out failed.");
      // Things changed since the prompt opened (e.g. a task is now pending): ask for the note.
      if (!note && /add a note/i.test(message)) {
        setPendingPrompt({ ...pendingPrompt, noteRequired: true, serverMessage: message });
        return;
      }
      setErrors((prev) => ({ ...prev, [site.entryKey]: message }));
      setPendingPrompt(null);
      bumpReset(site.entryKey);
    } finally {
      setConfirming(false);
    }
  }

  if (isLoading) {
    return (
      <div className="flex justify-center py-6">
        <LoadingSpinner />
      </div>
    );
  }

  if (sites.length === 0) {
    return (
      <p className="rounded-2xl bg-white/50 px-4 py-6 text-center text-sm text-grey-500">
        You have no sites assigned yet. Please contact your supervisor.
      </p>
    );
  }

  if (visibleSites.length === 0) {
    return (
      <div className="flex flex-col gap-2.5 rounded-2xl bg-white/70 p-4">
        <SlideButton
          label="No assigned sites today"
          variant="teal"
          disabled
          onComplete={() => {}}
        />
      </div>
    );
  }

  const site = visibleSites.find((s) => s.entryKey === selectedSiteId) ?? visibleSites[0];
  const error = errors[site.entryKey];
  const resetKey = resetKeys[site.entryKey] ?? 0;
  const checkedIn = site.status === "CHECKED_IN";
  const paused = site.status === "PAUSED";
  const forcedOut = site.status === "FORCED_CHECKOUT";
  const plainOut = site.status === "CHECKED_OUT";
  const sessionEnded = plainOut || forcedOut;
  const redoTasks = sessionEnded ? [] : redoTasksFor(site);
  // Open complaints hard-block checkout (the server enforces this too).
  const openComplaints = sessionEnded ? [] : openComplaintsFor(site.siteId);

  return (
    <div className="flex flex-col gap-3">
      <div key={site.entryKey} className="flex flex-col gap-2.5 rounded-2xl bg-white/70 p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex-1">
            {visibleSites.length > 1 ? (
              <SearchableSelect
                options={visibleSites.map((s) => ({
                  value: s.entryKey,
                  label: s.siteName,
                  sublabel: s.entryKey === checkedInSiteId ? "Checked in" : undefined,
                }))}
                value={site.entryKey}
                onChange={(key) => {
                  setSiteTouched(true);
                  setSelectedSiteId(key);
                }}
                placeholder="Select site"
                searchable={false}
              />
            ) : (
              <>
                <p className="truncate text-sm font-semibold text-on-surface">{site.siteName}</p>
                {site.streetAddress && (
                  <p className="truncate text-xs text-grey-500">{site.streetAddress}</p>
                )}
              </>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            {site.nfcRegistered && (
              <span
                title="NFC check-in available"
                className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-ink"
              >
                <Nfc size={12} /> NFC
              </span>
            )}
            {site.hasCoordinates && (
              <span
                title="Location check-in available"
                className="inline-flex items-center gap-1 rounded-full bg-grey-100 px-2 py-0.5 text-[11px] font-medium text-grey-700"
              >
                <MapPin size={12} /> Location
              </span>
            )}
          </div>
        </div>

        {site.support && (
          <p className="flex flex-wrap items-center gap-1.5 text-xs text-grey-700">
            <TemporaryBadge /> Helping {site.support.requesterName ?? "a colleague"} · {supportDates(site.support.startDate, site.support.endDate)}
          </p>
        )}

        {(site.contextWorkOrderId || site.workOrderSite || site.support) && (
          <SeeLocationButton location={{ ...site, name: site.siteName, address: site.streetAddress }} />
        )}

        {isCleaner && !sessionEnded && <CriticalComplaintsBanner siteId={site.siteId} />}

        {redoTasks.length > 0 && (
          <div className="rounded-xl border border-[#7C3AED]/30 bg-[#7C3AED]/10 px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#7C3AED]">
              <AlertTriangle size={14} className="shrink-0" aria-hidden="true" />
              {redoTasks.length} redo/complaint task{redoTasks.length > 1 ? "s" : ""} to
              complete this shift
            </p>
            <ul className="mt-1 list-disc pl-5 text-xs text-grey-700">
              {redoTasks.slice(0, 4).map((t) => (
                <li key={t.redoId ?? t.taskId}>
                  {t.name}
                  {t.areaName ? ` · ${t.areaName}` : ""}
                </li>
              ))}
              {redoTasks.length > 4 && <li>and {redoTasks.length - 4} more…</li>}
            </ul>
            <p className="mt-1 text-[11px] text-grey-500">
              You must finish these before you can check out.
            </p>
          </div>
        )}

        {openComplaints.length > 0 && (
          <div className="rounded-xl border border-[#ED5F25]/30 bg-[#ED5F25]/10 px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#ED5F25]">
              <AlertTriangle size={14} className="shrink-0" aria-hidden="true" />
              {openComplaints.length} open complaint{openComplaints.length > 1 ? "s" : ""} to complete
            </p>
            <p className="mt-1 text-[11px] text-grey-500">
              Open the Complaints tab, complete each complaint with photos, then you can check out.
            </p>
          </div>
        )}

        {paused && (
          <div className="rounded-xl border border-[#ED5F25]/40 bg-[#ED5F25]/10 px-3 py-2.5">
            <p className="flex items-center gap-1.5 text-xs font-semibold text-[#ED5F25]">
              <AlertTriangle size={14} className="shrink-0" aria-hidden="true" />
              Shift paused
            </p>
            <p className="mt-1 text-[11px] text-grey-600">
              {site.awayDistanceMeters
                ? `You moved about ${Math.round(site.awayDistanceMeters)} m from ${site.siteName}. `
                : `Your location was lost or the app was closed. `}
              {site.pauseRecheckAt
                          ? `We'll check your location again at ${new Date(site.pauseRecheckAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                              ...(site.timezone ? { timeZone: site.timezone } : {}),
                            })} ? if you're back on site, your shift restarts by itself. `
                          : isGeofenceTracked(site.trackingMode)
                            ? "Your shift restarts automatically when you're back on site (with your phone). "
                            : ""}
              Slide to start to keep completing tasks — they are view-only until you do.
            </p>
          </div>
        )}

        {checkedIn ? (
          <div className="flex flex-col gap-2">
            {site.minimumWorkMandatory && !site.contextWorkOrderId && (
              <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                {site.sessionScheduledEndAt
                  ? `This site requires the whole shift, until ${formatSiteTime(site.sessionScheduledEndAt, site.timezone)}. Leaving earlier is a forced check-out with a note.`
                  : site.checkInAt
                    ? `This site requires ${formatMinutes(site.minimumWorkMinutes ?? 60)} per visit — you can check out from ${formatSiteTime(
                        new Date(Date.parse(site.checkInAt) + (site.minimumWorkMinutes ?? 60) * 60_000).toISOString(),
                        site.timezone,
                      )}. Leaving earlier is a forced check-out with a note.`
                    : `This site requires ${formatMinutes(site.minimumWorkMinutes ?? 60)} per visit. Leaving earlier is a forced check-out with a note.`}
              </p>
            )}
            {!site.contextWorkOrderId && site.generalCheckInClosesAt && (
              <p className="text-[11px] text-grey-500">
                Check out before {formatSiteTime(site.generalCheckInClosesAt, site.timezone)} (end of General cleaning
                time) — after that the session is closed automatically as a forgotten check-out.
              </p>
            )}
            <SlideButton
              key={`out-${resetKey}`}
              label={openComplaints.length > 0 ? "Complete open complaints to check out" : "Slide to Check Out"}
              variant="checkout"
              completedLabel="Checking out…"
              disabled={openComplaints.length > 0}
              onComplete={() => run(site, "out")}
            />
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {sessionEnded && (
              <div
                className={cn(
                  "rounded-xl border px-3 py-2.5",
                  forcedOut ? "border-error/30 bg-error/10" : "border-success/30 bg-success/10",
                )}
              >
                <p
                  className={cn(
                    "flex items-center gap-1.5 text-xs font-semibold",
                    forcedOut ? "text-error" : "text-success",
                  )}
                >
                  {forcedOut ? (
                    <AlertTriangle size={14} className="shrink-0" aria-hidden="true" />
                  ) : (
                    <Check size={14} className="shrink-0" aria-hidden="true" />
                  )}
                  {site.checkedOutBy === "SYSTEM"
                    ? "Checked out by the system"
                    : forcedOut
                      ? "Force checked out"
                      : "Checked out"}
                  {site.checkOutAt ? ` at ${formatTime(site.checkOutAt)}` : ""}
                </p>
                {site.closeReason === "FORGOT_CHECKOUT" && (
                  <p className="mt-1 text-[11px] text-grey-700">
                    You didn&apos;t check out, so the system closed this session at the end of the General cleaning
                    time. Time while paused isn&apos;t counted.
                  </p>
                )}
                <p className="mt-1 text-[11px] text-grey-600">
                  You can slide to check in again to finish any remaining tasks.
                </p>
              </div>
            )}
            {!checkedIn && !paused && site.checkInClosedReason && (
              <p className="flex items-start gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                <AlertTriangle size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
                {site.checkInClosedReason}
              </p>
            )}
            {!checkedIn && !paused && !site.checkInClosedReason && site.checkInNotice && (
              <p className="flex items-start gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                <AlertTriangle size={12} className="mt-0.5 shrink-0" aria-hidden="true" />
                {site.checkInNotice}
              </p>
            )}
            {!site.shift && site.generalCheckInClosesAt && !site.contextWorkOrderId && (
              <span className="text-[11px] text-grey-500">
                Check-in until {formatSiteTime(site.generalCheckInClosesAt, site.timezone)}
              </span>
            )}
            {site.shifts.length > 0 && !site.shift && (
              <div className="flex flex-wrap items-center gap-1.5">
                {site.shifts.map((sh) => (
                  <span
                    key={sh.id}
                    className="inline-flex items-center gap-1 rounded-full bg-grey-100 px-2 py-0.5 text-[11px] font-medium text-grey-700"
                  >
                    <Clock size={12} aria-hidden="true" />
                    {sh.name} · {formatShiftTime(sh.startTime)}–{formatShiftTime(sh.endTime)}
                  </span>
                ))}
              </div>
            )}
            {site.shift && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-grey-700">
                <span className="inline-flex items-center gap-1 rounded-full bg-grey-100 px-2 py-0.5 font-medium">
                  <Clock size={12} aria-hidden="true" />
                  {site.shift.inProgress ? "Your shift" : "Next shift"} ·{" "}
                  {formatDate(site.shift.date, { weekday: "short", day: "numeric", month: "short" })}{" "}
                  {formatSiteTime(site.shift.startAt, site.timezone)}–{formatSiteTime(site.shift.endAt, site.timezone)}
                  {site.shift.moveMinutes !== 0 ? ` (moved ${site.shift.moveMinutes > 0 ? "+" : ""}${site.shift.moveMinutes}m)` : ""}
                </span>
                <span className="text-grey-500">
                  Check-in {formatSiteTime(site.shift.checkInOpensAt, site.timezone)}–
                  {formatSiteTime(site.shift.checkInClosesAt, site.timezone)}
                </span>
                {!paused && (
                  <a href="/dashboard/shifts" className="font-semibold text-ink underline">
                    Move today&apos;s shift
                  </a>
                )}
              </div>
            )}
            {!paused && site.contextWorkOrderId && site.workOrders[0] && (
              <span className="inline-flex items-center gap-1 self-start rounded-full bg-[#F97316]/10 px-2 py-0.5 text-[11px] font-medium text-[#C2410C]">
                <Clock size={12} aria-hidden="true" />
                Work order PO {site.workOrders[0].poId}
                {site.workOrders[0].checkInAllowed
                  ? ""
                  : site.workOrders[0].checkInOpensAt
                    ? ` · opens ${formatSiteTime(site.workOrders[0].checkInOpensAt, site.timezone)}`
                    : " · not open now"}
              </span>
            )}
            <SlideButton
              key={`in-${resetKey}`}
              label={paused ? "Slide to start" : "Slide to Check In"}
              variant="teal"
              completedLabel={paused ? "Starting…" : "Checking in…"}
              onComplete={() => run(site, "in")}
            />
            {site.nfcRegistered && nfcSupported && (
              <button
                type="button"
                onClick={scanAndCheckIn}
                disabled={scanning}
                className="flex items-center justify-center gap-2 rounded-full border border-primary/40 bg-primary/5 px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-primary/10 disabled:opacity-60"
              >
                <Nfc size={16} aria-hidden="true" />
                {scanning ? "Scanning… tap your phone to the tag" : "Scan NFC to check in"}
              </button>
            )}
          </div>
        )}

        {(checkedIn || sessionEnded) && (
          <p className="flex items-center justify-center gap-1 text-center text-xs text-grey-500">
            <LocateFixed size={12} />
            {site.poId ? `PO ${site.poId} · ` : ""}Checked in at {formatTime(site.checkInAt, site.timezone)}
            {site.checkOutAt ? ` · Checked out at ${formatTime(site.checkOutAt, site.timezone)}` : ""}
          </p>
        )}

        {error && (
          <p className="flex items-start gap-1.5 rounded-lg bg-error/10 px-3 py-2 text-xs font-medium text-error">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
            {error}
          </p>
        )}
      </div>

      {pendingPrompt && (
        <ModalPortal>
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pending-tasks-title"
        >
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => !confirming && setPendingPrompt(null)}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full max-w-md rounded-3xl bg-surface shadow-2xl">
            <div className="flex items-start justify-between gap-3 px-5 pt-5">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-error/10 text-error">
                  {pendingPrompt.awayFromSite ? (
                    <MapPinOff size={18} aria-hidden="true" />
                  ) : (
                    <AlertTriangle size={18} aria-hidden="true" />
                  )}
                </span>
                <h2 id="pending-tasks-title" className="text-base font-semibold text-on-surface">
                  {pendingPrompt.awayFromSite ? "You're away from the site" : "Forced check-out"}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close"
                disabled={confirming}
                onClick={() => setPendingPrompt(null)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-grey-500 transition-colors hover:bg-grey-100 disabled:opacity-50"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="px-5 pt-3">
              <p className="text-sm text-grey-700">
                {pendingPrompt.serverMessage ? (
                  <>{pendingPrompt.serverMessage}</>
                ) : (
                  <>
                    This is a forced check-out — you still have {pendingPrompt.tasks.length} unfinished task
                    {pendingPrompt.tasks.length === 1 ? "" : "s"} at{" "}
                    <span className="font-medium text-on-surface">{pendingPrompt.site.siteName}</span>.{" "}
                    Your supervisor and company admin will be notified to assign a cleaner to this site.
                  </>
                )}
              </p>

              {pendingPrompt.tasks.length > 0 && (
                <ul className="mt-3 max-h-48 space-y-2 overflow-y-auto rounded-2xl bg-white/70 p-3">
                  {pendingPrompt.tasks.map((t) => (
                    <li key={`${t.taskId}-${t.occurrenceDate}`} className="text-sm">
                      <p className="flex items-center gap-1.5 font-medium text-on-surface">
                        {t.name}
                        {t.criticalLevel === "HIGH" && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-danger/10 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-danger">
                            <AlertTriangle size={9} aria-hidden="true" />
                            High
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-grey-500">
                        {t.floorName} · {t.areaName}
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              <label className="mt-3 flex flex-col gap-1 text-xs font-medium text-grey-700">
                {pendingPrompt.noteRequired ? "Why are you leaving now? (required)" : "Add a note (optional)"}
                <textarea
                  value={forceNote}
                  onChange={(e) => setForceNote(e.target.value)}
                  maxLength={1000}
                  rows={3}
                  placeholder={
                    pendingPrompt.awayFromSite
                      ? "e.g. Finished and left, called to another site…"
                      : "e.g. Ran out of supplies, unwell, site locked…"
                  }
                  className="rounded-xl border border-grey-300 bg-white px-3 py-2 text-sm font-normal text-on-surface"
                />
              </label>
            </div>

            <div className="flex gap-3 px-5 pb-5 pt-4">
              <button
                type="button"
                disabled={confirming}
                onClick={() => setPendingPrompt(null)}
                className="flex-1 rounded-xl border border-grey-300 px-4 py-2.5 text-sm font-medium text-on-surface transition-colors hover:bg-grey-100 disabled:opacity-50"
              >
                {pendingPrompt.resume ? "Wait (stay paused)" : pendingPrompt.awayFromSite ? "Cancel" : "Keep working"}
              </button>
              <button
                type="button"
                disabled={confirming || (pendingPrompt.noteRequired && !forceNote.trim())}
                onClick={confirmPendingCheckout}
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-error px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-error/90 disabled:opacity-60"
              >
                {confirming ? "Checking out…" : "Force check-out"}
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}

      {earlyPrompt && (
        <ModalPortal>
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="early-checkout-title"
        >
          <div className="absolute inset-0 bg-black/50" onClick={() => setEarlyPrompt(null)} aria-hidden="true" />
          <div className="relative z-10 w-full max-w-md rounded-3xl bg-surface shadow-2xl">
            <div className="flex items-center gap-2 px-5 pt-5">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
                <Info size={18} aria-hidden="true" />
              </span>
              <h2 id="early-checkout-title" className="text-base font-semibold text-on-surface">
                Leaving before your shift ends
              </h2>
            </div>
            <p className="px-5 pt-3 text-sm text-grey-700">
              Your shift at <span className="font-medium text-on-surface">{earlyPrompt.site.siteName}</span> ends at{" "}
              {formatSiteTime(earlyPrompt.endsAt, earlyPrompt.site.timezone)}. You can still check out now — your
              hours are counted to the minute and the early check-out is recorded.
            </p>
            <div className="flex gap-3 px-5 pb-5 pt-4">
              <button
                type="button"
                onClick={() => setEarlyPrompt(null)}
                className="flex-1 rounded-xl border border-grey-300 px-4 py-2.5 text-sm font-medium text-on-surface transition-colors hover:bg-grey-100"
              >
                Stay
              </button>
              <button
                type="button"
                onClick={confirmEarlyCheckout}
                className="flex-1 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:opacity-90"
              >
                Check out
              </button>
            </div>
          </div>
        </div>
        </ModalPortal>
      )}

      {moveTrackingPrompt && (
        <MoveTrackingConfirm
          onCancel={() => setMoveTrackingPrompt(null)}
          onContinue={() => {
            const { proceed } = moveTrackingPrompt;
            setMoveTrackingPrompt(null);
            proceed();
          }}
        />
      )}

      {criticalAck && (
        <CriticalTaskAckModal
          siteName={criticalAck.site.siteName}
          tasks={criticalAck.tasks}
          onDone={() => {
            setCriticalAck(null);
            goToWork();
          }}
        />
      )}

      {checkoutAck && (
        <CriticalTaskAckModal
          siteName={checkoutAck.site.siteName}
          tasks={checkoutAck.tasks}
          showCompletionStatus
          confirmLabel="Confirm & check out"
          onCancel={() => setCheckoutAck(null)}
          onDone={() => {
            const site = checkoutAck.site;
            setCheckoutAck(null);
            void finishCheckout(site);
          }}
        />
      )}
    </div>
  );
}
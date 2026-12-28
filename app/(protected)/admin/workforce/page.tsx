"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { FileText } from "lucide-react";
import { useIsDrawerNav } from "@/components/layout/AppNav";
import { PageHeader } from "@/components/shared/PageHeader";
import { WorkforceCalendar, type AssignmentPrefill } from "@/components/admin/WorkforceCalendar";
import { SiteFilterSelect } from "@/components/admin/SiteFilterSelect";
import { NewAssignmentModal, type WorkOrderTaskConfig } from "@/components/admin/NewAssignmentModal";
import { DraftsModal } from "@/components/admin/DraftsModal";
import { SegmentedTabs } from "@/components/shared/SegmentedTabs";
import { TaskTemplatesTab } from "@/features/workforce/components/TaskTemplatesTab";
import { WorkOrdersSection } from "@/features/work-orders/components/WorkOrdersSection";
import { SiteManagement } from "@/features/user-management/components/SiteManagement";
import { SiteRoster, type RosterTaskScope } from "@/features/user-management/components/SiteRoster";
import { isSelectableInOperations, isWorkOrderOnlySite } from "@/features/user-management/schemas/site.schema";
import { CleanerManagement } from "@/features/cleaners/components/CleanerManagement";
import { StaffManagement } from "@/features/users/components/StaffManagement";
import { RatingsTab } from "@/features/ratings/components/RatingsTab";
import { LeaveManagementTab } from "@/features/leave/components/LeaveManagementTab";
import { SupportManagementTab } from "@/features/support/components/SupportManagementTab";
import { parseSupportDayRef } from "@/features/support/schemas/support.schema";
import { ShiftRequestsTab } from "@/features/shifts/components/ShiftRequestsTab";
import { DocumentReviewModal } from "@/features/users/components/DocumentReviewModal";
import { useMe } from "@/features/auth/hooks/useMe";
import { useSites } from "@/features/user-management/hooks/useSites";
import { useWorkOrders } from "@/features/work-orders/hooks/useWorkOrders";
import { isWorkOrderActiveInOperations, type WorkOrder } from "@/features/work-orders/schemas/workOrder.schema";
import { useDrafts } from "@/features/workforce/hooks/useDrafts";
import type { AssignmentDraft } from "@/features/workforce/schemas/draft.schema";
import { cn } from "@/lib/utils/cn";

// ── Helpers ─────────────────────────────────────────────────────────────────────

const MANAGER_TABS = ["Operations", "Work Orders", "Sites", "Cleaners", "Supervisors", "Ratings", "Leave", "Support", "Shift Requests", "Task Templates"] as const;
type Tab = (typeof MANAGER_TABS)[number];

/** URL-friendly slug per tab, so the selection survives refreshes and can be linked. */
const TAB_SLUG: Record<Tab, string> = {
  Operations: "operations",
  "Work Orders": "work-orders",
  Sites: "sites",
  Cleaners: "cleaners",
  Supervisors: "supervisors",
  Ratings: "ratings",
  Leave: "leave",
  Support: "support",
  "Shift Requests": "shift-requests",
  "Task Templates": "templates",
};
const SLUG_TAB: Record<string, Tab> = {
  operations: "Operations",
  "work-orders": "Work Orders",
  sites: "Sites",
  cleaners: "Cleaners",
  supervisors: "Supervisors",
  ratings: "Ratings",
  leave: "Leave",
  support: "Support",
  "shift-requests": "Shift Requests",
  templates: "Task Templates",
};

// ── Page ──────────────────────────────────────────────────────────────────────

function WorkforceContent() {
  const useDrawerNav = useIsDrawerNav();
  const me = useMe();
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // Clients/cleaners only get the operational calendar; site, cleaner and
  // template management stay with management roles.
  const isManager = me.data ? me.data.role !== "CLIENT" && me.data.role !== "CLEANER" : false;
  const isSupervisor = me.data?.role === "SUPERVISOR";
  // Supervisors manage day-to-day work at their own sites but not the Sites, Cleaners or Supervisors rosters.
  const tabs: Tab[] = isManager
    ? MANAGER_TABS.filter((t) => !isSupervisor || (t !== "Sites" && t !== "Cleaners" && t !== "Supervisors"))
    : ["Operations"];

  // URL is the source of truth; fall back to Operations for unknown/forbidden tabs.
  const requested = SLUG_TAB[searchParams.get("tab") ?? ""] ?? "Operations";
  const tab: Tab = tabs.includes(requested) ? requested : "Operations";

  function setTab(next: Tab) {
    const params = new URLSearchParams(searchParams.toString());
    params.set("tab", TAB_SLUG[next]);
    params.delete("request");
    params.delete("day");
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  // Operations shares one selected site between the header picker and the calendar.
  const sitesQuery = useSites();
  // Completed one-time work-order sites are hidden from the Operations picker.
  const operationsSites = useMemo(
    () => (sitesQuery.data ?? []).filter(isSelectableInOperations),
    [sitesQuery.data],
  );
  const [operationsSiteId, setOperationsSiteId] = useState("");
  // Which tasks the scope view shows, driven by the roster's expanded sections.
  const [taskScope, setTaskScope] = useState<RosterTaskScope | null>(null);
  // Preselect a site when arriving with ?site=<id> (e.g. from the schedule "Open in Operations" eye,
  // or right after creating a work order). Apply an incoming param once — even if a site is already
  // selected (this page stays mounted across tabs) — without overriding later manual changes.
  const siteParam = searchParams.get("site");
  const appliedSiteParamRef = useRef<string | null>(null);
  useEffect(() => {
    if (operationsSites.length === 0) return;
    if (
      siteParam &&
      siteParam !== appliedSiteParamRef.current &&
      operationsSites.some((s) => s.id === siteParam)
    ) {
      appliedSiteParamRef.current = siteParam;
      setOperationsSiteId(siteParam);
      return;
    }
    const valid = operationsSites.some((s) => s.id === operationsSiteId);
    if (!valid) {
      setOperationsSiteId(operationsSites[0]!.id);
    }
  }, [operationsSites, operationsSiteId, siteParam]);
  const selectedSite = operationsSites.find((s) => s.id === operationsSiteId) ?? null;

  // Work orders let work order sites lock task-adding to WORK_ORDER and show the PO id in the picker.
  const workOrdersQuery = useWorkOrders();
  // Active (not yet tasks-completed) work orders per site, newest first — same order as the roster.
  const activeWorkOrdersBySiteId = useMemo(() => {
    const map = new Map<string, WorkOrder[]>();
    for (const wo of workOrdersQuery.data ?? []) {
      if (!wo.siteId || !isWorkOrderActiveInOperations(wo.status)) continue;
      const list = map.get(wo.siteId) ?? [];
      list.push(wo);
      map.set(wo.siteId, list);
    }
    return map;
  }, [workOrdersQuery.data]);
  // The work order picked in the roster's work order section (reported by SiteRoster).
  const [rosterWorkOrderId, setRosterWorkOrderId] = useState<string | null>(null);

  /** The work order new tasks at this site go to: the roster's selection, else the newest active one. */
  function activeWorkOrderForSite(siteId: string | undefined): WorkOrder | undefined {
    if (!siteId) return undefined;
    const list = activeWorkOrdersBySiteId.get(siteId) ?? [];
    return list.find((w) => w.id === rosterWorkOrderId) ?? list[0];
  }

  // Show one-time work-order sites as "Site name · <poId>" so same-named sites stay distinguishable.
  // Legacy sites named after the PO id (or with no real name) fall back to just the PO id.
  const siteFilterOptions = useMemo(() => {
    const openWorkOrderBySiteId = new Map<string, WorkOrder>();
    for (const wo of workOrdersQuery.data ?? []) {
      if (wo.siteId && wo.status !== "COMPLETED") openWorkOrderBySiteId.set(wo.siteId, wo);
    }
    return operationsSites.map((s) => {
      const wo = s.oneTimeSite ? openWorkOrderBySiteId.get(s.id) : undefined;
      if (!wo) return { id: s.id, name: s.name };
      const siteName = s.name?.trim();
      const hasRealName = siteName && siteName !== wo.poId;
      return { id: s.id, name: hasRealName ? `${siteName} · ${wo.poId}` : wo.poId };
    });
  }, [operationsSites, workOrdersQuery.data]);

  // A work order site's locked WORK_ORDER config for the assignment modal (else undefined).
  function workOrderModeForSite(siteId: string | undefined): WorkOrderTaskConfig | undefined {
    if (!siteId) return undefined;
    const site = operationsSites.find((s) => s.id === siteId);
    if (!isWorkOrderOnlySite(site)) return undefined;
    const wo = activeWorkOrderForSite(siteId);
    if (!wo) return undefined;
    return {
      workOrderId: wo.id,
      poId: wo.poId,
      siteId: wo.siteId ?? siteId,
      startDate: wo.startDate ?? undefined,
      startTime: wo.startTime ? wo.startTime.slice(0, 5) : undefined,
      cleanerProfiles: wo.cleanerProfiles.map((p) => ({
        id: p.id,
        label: p.label,
        cleanerName: p.cleanerName,
      })),
      supervisorProfileIds: wo.supervisorProfiles.map((p) => p.id),
    };
  }

  const [newAssignmentOpen, setNewAssignmentOpen] = useState(false);
  const [prefill, setPrefill] = useState<AssignmentPrefill>({});
  const [loadedDraft, setLoadedDraft] = useState<{ id: string; payload: unknown } | null>(null);
  const [draftsOpen, setDraftsOpen] = useState(false);
  // Bumped on every open so the modal remounts with a fresh, empty form (no leftover tasks).
  const [assignmentModalKey, setAssignmentModalKey] = useState(0);

  const draftsQuery = useDrafts();
  const draftCount = draftsQuery.data?.length ?? 0;

  // Shown instead of opening the assignment form on a work order site with no active work order.
  const [assignmentNoticeState, setAssignmentNoticeState] = useState<{ siteId: string; text: string } | null>(null);
  const assignmentNotice =
    assignmentNoticeState && assignmentNoticeState.siteId === operationsSiteId ? assignmentNoticeState.text : null;
  const setAssignmentNotice = (text: string | null) =>
    setAssignmentNoticeState(text ? { siteId: operationsSiteId, text } : null);

  /** Work order sites only take their active work order's tasks; returns false (with a notice) when there's none. */
  function canAddTasksAt(siteId: string | undefined): boolean {
    const site = operationsSites.find((s) => s.id === siteId);
    if (!isWorkOrderOnlySite(site) || activeWorkOrderForSite(siteId)) {
      setAssignmentNotice(null);
      return true;
    }
    setAssignmentNotice(
      `${site?.name ?? "This site"} is a work order site with no active work order. Create or reopen a work order in Work Orders to add its tasks.`,
    );
    return false;
  }

  function handlePrefill(next: AssignmentPrefill) {
    if (!canAddTasksAt(next.siteId ?? operationsSiteId)) return;
    setLoadedDraft(null);
    setPrefill(next);
    setAssignmentModalKey((k) => k + 1);
    setNewAssignmentOpen(true);
  }

  function handleNewAssignmentButton() {
    if (!canAddTasksAt(operationsSiteId)) return;
    setLoadedDraft(null);
    // For a work order site, seed the work order's start date so the task lands on it.
    const woStart = isWorkOrderOnlySite(selectedSite) ? activeWorkOrderForSite(operationsSiteId)?.startDate : undefined;
    // Default to the site's start date when it's still in the future, so we don't seed a date
    // before the site begins operating.
    const start = woStart
      ? new Date(`${woStart}T00:00:00`)
      : selectedSite?.startDate
        ? new Date(`${selectedSite.startDate}T00:00:00`)
        : null;
    const todayMidnight = new Date();
    todayMidnight.setHours(0, 0, 0, 0);
    const date =
      woStart && start && !Number.isNaN(start.getTime())
        ? start
        : start && !Number.isNaN(start.getTime()) && start.getTime() > todayMidnight.getTime()
          ? start
          : new Date();
    // Seed the modal with the site currently selected in Operations.
    // Empty time lets the modal default to the site's General start for that day.
    setPrefill({ date, time: "", siteId: operationsSiteId || undefined });
    setAssignmentModalKey((k) => k + 1);
    setNewAssignmentOpen(true);
  }

  function handleLoadDraft(draft: AssignmentDraft) {
    setPrefill({});
    setLoadedDraft({ id: draft.id, payload: draft.payload });
    setDraftsOpen(false);
    setAssignmentModalKey((k) => k + 1);
    setNewAssignmentOpen(true);
  }

  function handleAssignmentModalClose() {
    setNewAssignmentOpen(false);
    setLoadedDraft(null);
  }

  // Notification deep-links: ?tab=support&request=<id> points at a request, &day=<ref> opens a day to approve.
  const supportDay = parseSupportDayRef(searchParams.get("day"));
  function closeSupportDay() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("day");
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  }

  // Notification deep-link: ?docUser=<userId> opens that person's compliance documents to verify.
  const docUserId = searchParams.get("docUser");
  function closeDocReview() {
    const params = new URLSearchParams(searchParams.toString());
    params.delete("docUser");
    const query = params.toString();
    router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return (
    <>
      {!useDrawerNav && (
        <div className="lg:hidden">
          <PageHeader title="Workforce" />
        </div>
      )}

      <div className={cn("px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8", !useDrawerNav ? "pb-28 lg:pb-8" : "pb-6 lg:pb-8")}>
        <div className="mx-auto max-w-7xl">
          {/* Table-header style section switcher */}
          <div className="mb-6">
            <SegmentedTabs<Tab> options={tabs} value={tab} onChange={setTab} />
          </div>

          {tab === "Operations" && (
            <>
              <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <SiteFilterSelect
                  sites={siteFilterOptions}
                  value={operationsSiteId}
                  onChange={setOperationsSiteId}
                  loading={sitesQuery.isLoading}
                  variant="field"
                />
                <div className="flex shrink-0 items-center gap-3">
                  {draftCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setDraftsOpen(true)}
                    className="flex items-center gap-2 rounded-xl border border-grey-300 px-4 py-2.5 text-sm font-medium text-on-surface transition-colors hover:bg-grey-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <FileText size={16} aria-hidden="true" />
                    Drafts
                    {draftCount > 0 && (
                      <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-ink">
                        {draftCount}
                      </span>
                    )}
                  </button>
                  )}
                  <button
                    type="button"
                    onClick={handleNewAssignmentButton}
                    className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                  >
                    + New Assignment
                  </button>
                </div>
              </div>

              {assignmentNotice && (
                <div
                  role="status"
                  className="mb-4 flex items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
                >
                  <span>{assignmentNotice}</span>
                  <button
                    type="button"
                    onClick={() => setAssignmentNotice(null)}
                    className="shrink-0 text-xs font-semibold underline"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {isManager && (
                <SiteRoster
                  key={selectedSite?.id ?? "none"}
                  site={selectedSite}
                  canManageSupervisors={!isSupervisor}
                  onTaskScopeChange={setTaskScope}
                  onWorkOrderChange={setRosterWorkOrderId}
                />
              )}

              <WorkforceCalendar
                onNewAssignment={handlePrefill}
                siteId={operationsSiteId}
                onSiteChange={setOperationsSiteId}
                taskScope={isManager ? taskScope : null}
              />
            </>
          )}

          {tab === "Sites" && (
            <SiteManagement
              onOpenOperations={(siteId) => {
                setOperationsSiteId(siteId);
                setTab("Operations");
              }}
            />
          )}
          {tab === "Work Orders" && <WorkOrdersSection />}
          {tab === "Cleaners" && <CleanerManagement />}
          {tab === "Supervisors" && <StaffManagement role="SUPERVISOR" noun="supervisor" />}
          {tab === "Ratings" && <RatingsTab />}
          {tab === "Leave" && <LeaveManagementTab />}
          {tab === "Support" && (
            <SupportManagementTab
              canApprove={!isSupervisor}
              highlightId={searchParams.get("request")}
              openDay={supportDay}
              onDayClosed={closeSupportDay}
            />
          )}
          {tab === "Shift Requests" && <ShiftRequestsTab />}
          {tab === "Task Templates" && <TaskTemplatesTab />}
        </div>

        {/* New Assignment Modal */}
        <NewAssignmentModal
          key={assignmentModalKey}
          open={newAssignmentOpen}
          onClose={handleAssignmentModalClose}
          defaultDate={prefill.date}
          defaultTime={prefill.time}
          defaultSiteId={prefill.siteId}
          defaultFloorId={prefill.floorId}
          lockFloor={prefill.lockFloor}
          defaultAreaId={prefill.areaId}
          defaultAreaIds={prefill.areaIds}
          defaultAreaGroupId={prefill.areaGroupId}
          defaultTaskName={prefill.taskName}
          scopeMode={prefill.mode}
          scopeWeekday={prefill.weekday}
          sourceTask={prefill.sourceTask}
          workOrderMode={workOrderModeForSite(prefill.siteId ?? operationsSiteId)}
          loadedDraft={loadedDraft}
        />

        {/* Drafts Modal */}
        <DraftsModal open={draftsOpen} onClose={() => setDraftsOpen(false)} onLoad={handleLoadDraft} />

        {/* Notification deep-link: review a person's compliance documents. */}
        <DocumentReviewModal userId={docUserId} onClose={closeDocReview} />
      </div>
    </>
  );
}

export default function WorkforcePage() {
  return (
    <Suspense fallback={null}>
      <WorkforceContent />
    </Suspense>
  );
}

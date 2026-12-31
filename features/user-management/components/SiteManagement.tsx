"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, CalendarClock, Eye, ArrowUpRight, QrCode, ListChecks } from "lucide-react";
import { SearchInput } from "@/components/shared/SearchInput";
import { InitialsAvatar } from "@/components/shared/InitialsAvatar";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { DataTable, type Column } from "./DataTable";
import { RowMenu } from "./RowMenu";
import { ConfirmDialog } from "./ConfirmDialog";
import { SiteFormModal } from "./SiteFormModal";
import { SiteDetailView } from "./SiteDetailView";
import { WorkingDaysSelector } from "./WorkingDaysSelector";
import { SupervisorScheduleModal } from "./SupervisorScheduleModal";
import { SitePublicPageModal } from "@/features/site-public-page/components/SitePublicPageModal";
import { useSites, useDeleteSite } from "@/features/user-management/hooks/useSites";
import { useSupervisorSiteFilter } from "@/features/user-management/hooks/useSupervisorSites";
import { useMe } from "@/features/auth/hooks/useMe";
import { isAdminRole } from "@/lib/auth/roles";
import { useSetupProgress } from "@/features/setup-progress/hooks/useSetupProgress";
import { isReady, type SetupFix } from "@/features/setup-progress/lib/progress";
import { SetupProgressButton } from "@/features/setup-progress/components/SetupProgressButton";
import { SetupAttentionBar } from "@/features/setup-progress/components/SetupAttentionBar";
import { SetupChecklistModal } from "@/features/setup-progress/components/SetupChecklistModal";
import { SITE_TYPE_LABELS, type Site } from "@/features/user-management/schemas/site.schema";

type SiteDetail =
  | { kind: "create" }
  | { kind: "view"; site: Site }
  | { kind: "edit"; site: Site }
  | { kind: "schedule"; site: Site };

interface SiteManagementProps {
  /** When true, manage only work-order-only sites (lighter form, no inspection schedule). */
  workOrderSite?: boolean;
  /** Bump this value to programmatically open the create form (used by the Work Orders section). */
  openCreateSignal?: number;
  /** When provided, each site row links to the Operations tab for that site. */
  onOpenOperations?: (siteId: string) => void;
}

export function SiteManagement({ workOrderSite = false, openCreateSignal, onOpenOperations }: SiteManagementProps = {}) {
  const query = useSites();
  const deleteMutation = useDeleteSite();

  const me = useMe();
  const isSupervisor = me.data?.role === "SUPERVISOR";

  const [search, setSearch] = useState("");
  const [detail, setDetail] = useState<SiteDetail | null>(null);
  const [deleting, setDeleting] = useState<Site | null>(null);
  const [publicPage, setPublicPage] = useState<Site | null>(null);
  const [checklist, setChecklist] = useState<Site | null>(null);
  const [onlyUnready, setOnlyUnready] = useState(false);
  const router = useRouter();

  // Work order sites are set up through their work orders, which have a checklist each.
  const showSetup = !workOrderSite && isAdminRole(me.data?.role);
  const setup = useSetupProgress("sites", showSetup);
  const checklistProgress = checklist && setup.byId.get(checklist.id);

  // Allow the parent Work Orders section to open the create form via a changing signal.
  useEffect(() => {
    if (openCreateSignal) setDetail({ kind: "create" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openCreateSignal]);

  // A supervisor only ever sees sites they're assigned to — there's no bulk "my
  // sites" endpoint, so this filters the full list against each site's roster.
  const supervisorSites = useSupervisorSiteFilter(
    isSupervisor ? query.data ?? [] : [],
    isSupervisor ? me.data?.id : undefined,
  );

  const rows = useMemo(() => {
    const base = isSupervisor ? supervisorSites.sites : query.data ?? [];
    const unready = setup.list.filter((p) => !isReady(p)).map((p) => p.id);
    const list = base.filter(
      (s) => Boolean(s.workOrderSite) === workOrderSite && (!onlyUnready || unready.length === 0 || unready.includes(s.id)),
    );
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.clientCompanyName.toLowerCase().includes(q) ||
        s.clientName.toLowerCase().includes(q) ||
        (s.contactPersonName ?? "").toLowerCase().includes(q) ||
        (s.streetAddress ?? "").toLowerCase().includes(q),
    );
  }, [query.data, search, isSupervisor, supervisorSites.sites, workOrderSite, onlyUnready, setup.list]);

  function openOperations(siteId: string) {
    if (onOpenOperations) onOpenOperations(siteId);
    else router.push(`/admin/workforce?tab=operations&site=${siteId}`);
  }

  function fixSite(site: Site, key: string): SetupFix | null {
    switch (key) {
      case "ADDRESS":
      case "CLEANING_TIME":
      case "CLIENT_AMOUNT":
      case "STAFF_AMOUNTS":
        return { label: "Edit site", run: () => setDetail({ kind: "edit", site }) };
      case "TASKS":
        return { label: "Add tasks", run: () => openOperations(site.id) };
      case "CLEANERS":
      case "SUPERVISORS":
        return { label: "Assign", run: () => openOperations(site.id) };
      case "SAFETY_SHEETS":
        return { label: "Add sheets", run: () => setPublicPage(site) };
      default:
        return null;
    }
  }

  const allColumns: Column<Site>[] = [
    {
      header: "Site",
      sortAccessor: (s) => s.name.toLowerCase(),
      cell: (s) => (
        <div className="flex items-center gap-1.5">
          <div className="min-w-0">
            <span className="font-medium text-on-surface">{s.name}</span>
            {s.streetAddress && <span className="block text-xs text-grey-500">{s.streetAddress}</span>}
          </div>
          {onOpenOperations && !isSupervisor && (
            <button
              type="button"
              onClick={() => onOpenOperations(s.id)}
              aria-label={`Open ${s.name} in Operations`}
              title="Open in Operations"
              className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-grey-500 transition-colors hover:bg-primary/10 hover:text-primary"
            >
              <ArrowUpRight size={15} aria-hidden="true" />
            </button>
          )}
        </div>
      ),
    },
    {
      header: "Setup",
      sortAccessor: (s) => setup.byId.get(s.id)?.percent,
      cell: (s) => <SetupProgressButton progress={setup.byId.get(s.id)} name={s.name} onOpen={() => setChecklist(s)} />,
    },
    {
      header: "Client-company",
      sortAccessor: (s) => s.clientCompanyName.toLowerCase(),
      cell: (s) => (
        <span className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-ink">
          {s.clientCompanyName}
        </span>
      ),
    },
    {
      header: workOrderSite ? "Type" : "Schedule",
      cell: (s) =>
        workOrderSite ? (
          <span className="rounded-full bg-grey-100 px-2.5 py-0.5 text-xs font-medium text-grey-700">
            {SITE_TYPE_LABELS[s.siteType]}
          </span>
        ) : (
          <div className="flex flex-col gap-1">
            <WorkingDaysSelector value={s.workingDays ?? []} readOnly size="sm" />
            {(s.startDate || s.endDate) && (
              <span className="text-xs text-grey-500">
                {s.startDate ?? "—"} → {s.endDate ?? "open"}
              </span>
            )}
          </div>
        ),
    },
    {
      header: "Cleaners",
      cell: (s) => (
        <ProfileAvatars
          people={s.cleanerProfiles
            .filter((p) => p.cleanerName)
            .map((p) => ({ id: p.id, name: p.cleanerName! }))}
        />
      ),
    },
    {
      header: "Supervisors",
      cell: (s) => (
        <ProfileAvatars
          people={s.supervisorProfiles
            .filter((p) => p.supervisorName)
            .map((p) => ({ id: p.id, name: p.supervisorName! }))}
        />
      ),
    },
    {
      header: "",
      headerClassName: "text-right",
      cellClassName: "text-right",
      cell: (s) =>
        isSupervisor ? null : (
          <div className="flex justify-end">
            <RowMenu
              label={`Actions for ${s.name}`}
              items={[
                {
                  label: "View",
                  icon: Eye,
                  onClick: () => setDetail({ kind: "view", site: s }),
                },
                ...(setup.byId.has(s.id)
                  ? [{ label: "Setup checklist", icon: ListChecks, onClick: () => setChecklist(s) }]
                  : []),
                {
                  label: "QR code & public page",
                  icon: QrCode,
                  onClick: () => setPublicPage(s),
                },
                ...(workOrderSite
                  ? []
                  : [
                      {
                        label: "Inspection schedule",
                        icon: CalendarClock,
                        onClick: () => setDetail({ kind: "schedule", site: s }),
                      },
                    ]),
                {
                  label: "Edit",
                  icon: Pencil,
                  onClick: () => setDetail({ kind: "edit", site: s }),
                },
                {
                  label: "Delete",
                  icon: Trash2,
                  destructive: true,
                  onClick: () => setDeleting(s),
                },
              ]}
            />
          </div>
        ),
    },
  ];

  // Supervisors don't see the client-facing company column. Work order sites have no site-level
  // cleaners/supervisors (their staff sit on each work order), so those columns are dropped there.
  const columns = allColumns.filter(
    (c) =>
      !(!showSetup && c.header === "Setup") &&
      !(isSupervisor && String(c.header) === "Client-company") &&
      !(workOrderSite && ["Cleaners", "Supervisors"].includes(String(c.header))),
  );

  function openCreate() {
    setDetail({ kind: "create" });
  }

  function confirmDelete() {
    if (!deleting) return;
    deleteMutation.mutate(deleting.id, { onSuccess: () => setDeleting(null) });
  }

  return (
    <div className="flex flex-col gap-4">
      {detail ? (
        detail.kind === "create" || detail.kind === "edit" ? (
          <SiteFormModal
            embedded
            open
            onClose={() => setDetail(null)}
            site={detail.kind === "edit" ? detail.site : null}
            workOrderSite={workOrderSite}
          />
        ) : detail.kind === "view" ? (
          <SiteDetailView open onClose={() => setDetail(null)} site={detail.site} />
        ) : (
          <SupervisorScheduleModal embedded open onClose={() => setDetail(null)} site={detail.site} />
        )
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SearchInput value={search} onChange={setSearch} placeholder="Search sites…" className="sm:max-w-xs" />
            {!isSupervisor && (
              <button
                type="button"
                onClick={openCreate}
                className="flex items-center justify-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-on-primary transition-opacity hover:opacity-90"
              >
                <Plus size={18} aria-hidden="true" />
                {workOrderSite ? "Add work order site" : "Add site"}
              </button>
            )}
          </div>

          {showSetup && <SetupAttentionBar list={setup.list} noun="site" only={onlyUnready} onOnlyChange={setOnlyUnready} />}

          <DataTable
            rows={rows}
            columns={columns}
            getRowId={(s) => s.id}
            isLoading={query.isLoading || (isSupervisor && supervisorSites.isLoading)}
            isError={query.isError}
            errorMessage="Failed to load sites."
            emptyTitle={workOrderSite ? "No work order sites yet" : "No sites yet"}
            emptyDescription={
              isSupervisor
                ? "No sites are assigned to you yet."
                : workOrderSite
                  ? "Add a work order site — a lighter site used only for work orders."
                  : "Add your first site and link it to a client-company and client."
            }
          />
        </>
      )}

      {checklist && checklistProgress && (
        <SetupChecklistModal
          name={checklist.name}
          noun="site"
          progress={checklistProgress}
          fix={(key) => fixSite(checklist, key)}
          onClose={() => setChecklist(null)}
        />
      )}

      {publicPage && (
        <SitePublicPageModal siteId={publicPage.id} siteName={publicPage.name} onClose={() => setPublicPage(null)} />
      )}

      <ConfirmDialog
        open={!!deleting}
        title="Delete site"
        description={`Are you sure you want to delete "${deleting?.name}"? This action cannot be undone.`}
        isPending={deleteMutation.isPending}
        error={deleteMutation.isError ? getErrorMessage(deleteMutation.error) : undefined}
        onConfirm={confirmDelete}
        onClose={() => {
          setDeleting(null);
          deleteMutation.reset();
        }}
      />
    </div>
  );
}

/** Overlapping initials avatars for a site's assigned cleaners or supervisors. */
function ProfileAvatars({ people }: { people: { id: string; name: string }[] }) {
  if (people.length === 0) return <span className="text-xs text-grey-400">—</span>;
  const shown = people.slice(0, 5);
  const extra = people.length - shown.length;
  return (
    <div className="flex items-center">
      {shown.map((p) => (
        <InitialsAvatar
          key={p.id}
          name={p.name}
          size={28}
          className="-ml-1.5 ring-2 ring-white first:ml-0"
        />
      ))}
      {extra > 0 && (
        <span className="-ml-1.5 flex h-7 min-w-[28px] items-center justify-center rounded-full bg-grey-200 px-1 text-[11px] font-semibold text-grey-600 ring-2 ring-white">
          +{extra}
        </span>
      )}
    </div>
  );
}

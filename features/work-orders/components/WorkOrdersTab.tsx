"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Eye, Pencil, Trash2, Users, UserCog, ListPlus, Building2, Wallet, DollarSign, Send, Files, History, Handshake, Mail, ListChecks } from "lucide-react";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { EmptyState } from "@/components/shared/EmptyState";
import { SearchInput } from "@/components/shared/SearchInput";
import { TablePagination, TABLE_PAGE_SIZES } from "@/components/shared/TablePagination";
import { RowMenu } from "@/features/user-management/components/RowMenu";
import { ConfirmDialog } from "@/features/user-management/components/ConfirmDialog";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { NewAssignmentModal, type WorkOrderTaskConfig } from "@/components/admin/NewAssignmentModal";
import { useWorkOrders, useDeleteWorkOrder, useUpdateWorkOrderStatus } from "@/features/work-orders/hooks/useWorkOrders";
import { useWorkOrderHours } from "@/features/work-orders/hooks/useWorkOrderHours";
import { useMe } from "@/features/auth/hooks/useMe";
import { COMPANY_MANAGER_ROLES } from "@/features/users/lib/permissions";
import {
  WORK_ORDER_STATUS_VALUES,
  WORK_ORDER_STATUS_LABELS,
  type WorkOrder,
  type WorkOrderStatus,
} from "@/features/work-orders/schemas/workOrder.schema";
import { WorkOrderFormModal } from "./WorkOrderFormModal";
import { WorkOrderDetailModal } from "./WorkOrderDetailModal";
import { WorkOrderProfilesModal } from "./WorkOrderProfilesModal";
import { WorkOrderSharesModal } from "./WorkOrderSharesModal";
import { WorkOrderBillingModal } from "./WorkOrderBillingModal";
import { WorkOrderSendModal } from "./WorkOrderSendModal";
import { WorkOrderDocumentsModal } from "./WorkOrderDocumentsModal";
import { WorkOrderAuditModal } from "./WorkOrderAuditModal";
import { OutsourceAmountModal } from "./OutsourceAmountModal";
import { useSetupProgress } from "@/features/setup-progress/hooks/useSetupProgress";
import { isReady, type SetupFix } from "@/features/setup-progress/lib/progress";
import { SetupProgressButton } from "@/features/setup-progress/components/SetupProgressButton";
import { SetupAttentionBar } from "@/features/setup-progress/components/SetupAttentionBar";
import { SetupChecklistModal } from "@/features/setup-progress/components/SetupChecklistModal";
import { canManageWorkOrderBilling, clientAmountText, formatAud } from "@/features/work-orders/lib/billing";
import { useEmailOutsourceCompany } from "@/features/work-orders/hooks/useWorkOrderBilling";
import type { DocumentSubject } from "@/features/work-orders/lib/documentSubject";
import {
  canQuoteOutsource,
  sendableDocument,
  WORK_ORDER_DOCUMENT_LABELS,
  type WorkOrderDocumentType,
} from "@/features/work-orders/schemas/workOrderBilling.schema";
import { formatDate } from "@/lib/utils/format";

/** Compact span of the dates a work order has tasks on (derived from its task occurrences). */
function formatDates(dates?: string[] | null): string {
  if (!dates || dates.length === 0) return "—";
  const sorted = [...dates].sort();
  const first = formatDate(sorted[0]);
  if (sorted.length === 1) return first;
  return `${first} → ${formatDate(sorted[sorted.length - 1])} (${sorted.length}d)`;
}

/** Marks work orders the client raised through the portal (awaiting review while Pending). */
function ClientRequestBadge() {
  return (
    <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-700">
      Client request
    </span>
  );
}

const STATUS_STYLES: Record<WorkOrderStatus, string> = {
  PENDING: "bg-grey-100 text-grey-600",
  APPROVED: "bg-blue-100 text-blue-700",
  ONGOING: "bg-amber-100 text-amber-700",
  TASKS_COMPLETED: "bg-teal-100 text-teal-700",
  PENDING_REVIEW: "bg-purple-100 text-purple-700",
  COMPLETED: "bg-success/10 text-success",
};

/** Work Orders tab — out-of-scope client jobs with their own cleaner/supervisor slots. */
export function WorkOrdersTab({ onAddWorkOrderSite }: { onAddWorkOrderSite?: () => void } = {}) {
  const workOrdersQuery = useWorkOrders();
  const deleteWorkOrder = useDeleteWorkOrder();
  const updateStatus = useUpdateWorkOrderStatus();
  const me = useMe();
  const router = useRouter();
  // Creating work orders and viewing client pricing is company-admin/super-admin only.
  const canManage = !!me.data && COMPANY_MANAGER_ROLES.has(me.data.role);
  const isSupervisor = me.data?.role === "SUPERVISOR";

  const [search, setSearch] = useState("");
  const [formModal, setFormModal] = useState<{ workOrder: WorkOrder | null } | null>(null);
  const [detail, setDetail] = useState<WorkOrder | null>(null);
  const [manage, setManage] = useState<{ workOrder: WorkOrder; kind: "cleaner" | "supervisor" } | null>(null);
  const [shares, setShares] = useState<{ workOrder: WorkOrder; complete: boolean } | null>(null);
  const [addTasks, setAddTasks] = useState<WorkOrder | null>(null);
  const canBill = canManageWorkOrderBilling(me.data?.role);
  const [billing, setBilling] = useState<
    ({ workOrder: WorkOrder } & ({ view: "amount" | "outsourceAmount" | "documents" | "audit" } | { view: "send"; type: WorkOrderDocumentType })) | null
  >(null);
  const subject: DocumentSubject | null = billing && { kind: "workOrder", id: billing.workOrder.id, poId: billing.workOrder.poId };
  const emailCompany = useEmailOutsourceCompany();
  const [pendingEmail, setPendingEmail] = useState<WorkOrder | null>(null);
  const setup = useSetupProgress("workOrders", canBill);
  const [checklist, setChecklist] = useState<WorkOrder | null>(null);
  const checklistProgress = checklist && setup.byId.get(checklist.id);
  const [onlyUnready, setOnlyUnready] = useState(false);
  // A just-created work order awaiting the "add tasks now?" prompt.
  const [promptAddTasks, setPromptAddTasks] = useState<WorkOrder | null>(null);
  const [pendingDelete, setPendingDelete] = useState<WorkOrder | null>(null);
  const [pendingStatus, setPendingStatus] = useState<{ workOrder: WorkOrder; status: WorkOrderStatus } | null>(null);
  const [banner, setBanner] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  // Client review / completion needs the final cleaners share approved first — check before confirming.
  const needsFinalShare =
    !!pendingStatus && (pendingStatus.status === "PENDING_REVIEW" || pendingStatus.status === "COMPLETED");
  const shareCheck = useWorkOrderHours(pendingStatus?.workOrder.id, needsFinalShare);
  const shareBlocked =
    needsFinalShare && !!shareCheck.data && shareCheck.data.entries.length > 0 && !shareCheck.data.approved;
  const shareUnit = shareCheck.data?.mode === "RATE_PER_HOUR" ? "hours" : "amount";

  const workOrders = useMemo(() => {
    const unready = setup.list.filter((p) => !isReady(p)).map((p) => p.id);
    const list = (workOrdersQuery.data ?? []).filter((w) => !onlyUnready || unready.length === 0 || unready.includes(w.id));
    const q = search.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (w) => w.poId.toLowerCase().includes(q) || (w.siteName ?? "").toLowerCase().includes(q),
    );
  }, [workOrdersQuery.data, search, onlyUnready, setup.list]);

  // Client-side pagination over the (searched) list; the page is clamped so removals never strand it.
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState<number>(TABLE_PAGE_SIZES[0]);
  const pageCount = Math.max(1, Math.ceil(workOrders.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pagedWorkOrders = useMemo(
    () => workOrders.slice((currentPage - 1) * pageSize, currentPage * pageSize),
    [workOrders, currentPage, pageSize],
  );

  function fixWorkOrder(w: WorkOrder, key: string): SetupFix | null {
    switch (key) {
      case "ADDRESS":
      case "START_DATE":
        return { label: "Edit", run: () => setFormModal({ workOrder: w }) };
      case "STAFF_AMOUNTS":
        // Client service managers don't see what the staff are allocated.
        return canManage ? { label: "Edit", run: () => setFormModal({ workOrder: w }) } : null;
      case "TASKS":
        return { label: "Add tasks", run: () => setAddTasks(w) };
      case "CLEANERS":
        return { label: "Assign", run: () => setManage({ workOrder: w, kind: "cleaner" }) };
      case "SUPERVISORS":
        return { label: "Assign", run: () => setManage({ workOrder: w, kind: "supervisor" }) };
      case "CLIENT_AMOUNT":
        return { label: "Set amount", run: () => setBilling({ workOrder: w, view: "amount" }) };
      case "OUTSOURCE_AMOUNT":
        return { label: "Set amount", run: () => setBilling({ workOrder: w, view: "outsourceAmount" }) };
      case "CLEANERS_SHARE":
        return w.cleanerProfiles.some((p) => p.cleanerId)
          ? { label: "Review", run: () => setShares({ workOrder: w, complete: false }) }
          : null;
      case "OUTSOURCE_EMAIL":
        return canQuoteOutsource(w)
          ? {
              label: "Send email",
              run: () => {
                emailCompany.reset();
                setPendingEmail(w);
              },
            }
          : null;
      default:
        return null;
    }
  }

  function confirmDelete() {
    if (!pendingDelete) return;
    deleteWorkOrder.mutate(pendingDelete.id, {
      onSuccess: () => {
        setBanner({ kind: "success", text: `Work order ${pendingDelete.poId} removed.` });
        setPendingDelete(null);
      },
    });
  }

  function confirmStatusChange() {
    if (!pendingStatus) return;
    const { workOrder, status } = pendingStatus;
    if (shareBlocked) {
      setPendingStatus(null);
      setShares({ workOrder, complete: false });
      return;
    }
    updateStatus.mutate(
      { id: workOrder.id, status },
      {
        onSuccess: () => {
          setBanner({
            kind: "success",
            text:
              status === "PENDING_REVIEW"
                ? `Work order ${workOrder.poId} marked for review — the client has been emailed and notified.`
                : status === "TASKS_COMPLETED"
                  ? `Work order ${workOrder.poId} tasks completed — company admins and client service managers have been notified.`
                  : `Work order ${workOrder.poId} set to ${WORK_ORDER_STATUS_LABELS[status]}.`,
          });
          setPendingStatus(null);
        },
      },
    );
  }

  const addTasksConfig: WorkOrderTaskConfig | null = addTasks
    ? {
        workOrderId: addTasks.id,
        poId: addTasks.poId,
        siteId: addTasks.siteId ?? "",
        startDate: addTasks.startDate ?? undefined,
        startTime: addTasks.startTime ? addTasks.startTime.slice(0, 5) : undefined,
        cleanerProfiles: addTasks.cleanerProfiles.map((p) => ({
          id: p.id,
          label: p.label,
          cleanerName: p.cleanerName,
        })),
        supervisorProfileIds: addTasks.supervisorProfiles.map((p) => p.id),
      }
    : null;

  return (
    <>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Search by PO ID or site name…"
          className="w-full sm:max-w-xs"
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          {onAddWorkOrderSite && (
            <button
              type="button"
              onClick={onAddWorkOrderSite}
              className="flex items-center gap-2 rounded-full border border-grey-300 px-5 py-2.5 text-sm font-semibold text-on-surface transition-colors hover:bg-grey-100"
            >
              <Building2 size={18} aria-hidden="true" />
              Add work order site
            </button>
          )}
          {canManage && (
          <button
            type="button"
            onClick={() => {
              setBanner(null);
              setFormModal({ workOrder: null });
            }}
            className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            <Plus size={18} aria-hidden="true" />
            New work order
          </button>
          )}
        </div>
      </div>

      {banner && (
        <p
          role="status"
          className={`mb-4 rounded-lg px-3 py-2 text-sm font-medium ${
            banner.kind === "success" ? "bg-success/10 text-success" : "bg-error/10 text-error"
          }`}
        >
          {banner.text}
        </p>
      )}

      {canBill && setup.list.length > 0 && (
        <div className="mb-4">
          <SetupAttentionBar
            list={setup.list}
            noun="work order"
            only={onlyUnready}
            onOnlyChange={(only) => {
              setOnlyUnready(only);
              setPage(1);
            }}
          />
        </div>
      )}

      <div className="overflow-hidden rounded-2xl bg-surface shadow-sm">
        {workOrdersQuery.isLoading ? (
          <div className="flex justify-center py-16">
            <LoadingSpinner />
          </div>
        ) : workOrdersQuery.isError ? (
          <div className="p-6 text-sm font-medium text-error">{getErrorMessage(workOrdersQuery.error)}</div>
        ) : workOrders.length > 0 ? (
          <>
          {isSupervisor && (
            <ul className="divide-y divide-grey-100 md:hidden">
              {pagedWorkOrders.map((w) => {
                const isCompleted =
                  WORK_ORDER_STATUS_VALUES.indexOf(w.status) >= WORK_ORDER_STATUS_VALUES.indexOf("TASKS_COMPLETED");
                return (
                  <li key={w.id} className="flex flex-col gap-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <button type="button" onClick={() => setDetail(w)} className="min-w-0 text-left">
                        <p className="flex items-center gap-1.5 font-semibold text-on-surface">
                          {w.poId}
                          {w.requestedByClient && <ClientRequestBadge />}
                          {w.changesRequested && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">Client asked for changes</span>}
                        </p>
                        <p className="truncate text-xs text-grey-500">{w.siteName ?? "—"}</p>
                        <p className="text-xs text-grey-500">{formatDates(w.taskDates)}</p>
                      </button>
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[w.status]}`}>
                        {WORK_ORDER_STATUS_LABELS[w.status]}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setDetail(w)}
                        className="inline-flex items-center gap-1.5 rounded-full border border-grey-300 px-3 py-1.5 text-xs font-medium text-on-surface"
                      >
                        <Eye size={14} aria-hidden="true" /> Details
                      </button>
                      {!w.outsourceCompanyId && (
                      <button
                        type="button"
                        onClick={() => setShares({ workOrder: w, complete: false })}
                        className="inline-flex items-center gap-1.5 rounded-full border border-grey-300 px-3 py-1.5 text-xs font-medium text-on-surface"
                      >
                        <Wallet size={14} aria-hidden="true" /> Cleaners share
                      </button>
                      )}
                      <button
                        type="button"
                        disabled={isCompleted || updateStatus.isPending}
                        onClick={() => {
                          setBanner(null);
                          setShares({ workOrder: w, complete: true });
                        }}
                        className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                          isCompleted ? "bg-teal-100 text-teal-700" : "bg-primary text-white"
                        }`}
                      >
                        {isCompleted ? "Tasks completed" : "Mark completed"}
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
          <div className={isSupervisor ? "hidden overflow-x-auto md:block" : "overflow-x-auto"}>
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-grey-300 text-xs uppercase tracking-wide text-grey-500">
                  <th className="px-5 py-3 font-medium">PO ID</th>
                  {canBill && <th className="px-5 py-3 font-medium">Setup</th>}
                  <th className="px-5 py-3 font-medium">Site</th>
                  <th className="px-5 py-3 font-medium">Dates</th>
                  {!isSupervisor && <th className="px-5 py-3 font-medium">Cleaners</th>}
                  {!isSupervisor && <th className="px-5 py-3 font-medium">Tasks</th>}
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {pagedWorkOrders.map((w) => (
                  <tr key={w.id} className="border-b border-grey-100 last:border-0">
                    <td className="px-5 py-3.5 font-medium text-on-surface">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="whitespace-nowrap">{w.poId}</span>
                        {w.requestedByClient && <ClientRequestBadge />}
                        {w.changesRequested && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">Client asked for changes</span>}
                      </span>
                    </td>
                    {canBill && (
                      <td className="px-5 py-3.5">
                        <SetupProgressButton progress={setup.byId.get(w.id)} name={w.poId} onOpen={() => setChecklist(w)} />
                      </td>
                    )}
                    <td className="px-5 py-3.5 text-grey-700">{w.siteName ?? "—"}</td>
                    <td className="px-5 py-3.5 text-grey-700">{formatDates(w.taskDates)}</td>
                    {!isSupervisor && (
                    <td className="px-5 py-3.5 text-grey-700">
                      {w.outsourceCompanyId
                        ? <span title="Outsourced">{w.outsourceCompanyName} <span className="text-xs text-grey-500">(outsourced)</span></span>
                        : `${w.cleanerProfiles.filter((s) => s.cleanerId).length}/${w.numberOfCleaners}`}
                      {w.outsourceCompanyId && canBill && (
                        <span className="mt-0.5 block text-xs text-grey-600">
                          Client {clientAmountText(w)}<br />
                          Outsource {w.outsourceAmount == null ? "Not set" : formatAud(w.outsourceAmount)}
                        </span>
                      )}
                    </td>
                    )}
                    {!isSupervisor && <td className="px-5 py-3.5 text-grey-700">{w.taskCount}</td>}
                    <td className="px-5 py-3.5">
                      {isSupervisor ? (
                        <span
                          className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[w.status]}`}
                        >
                          {WORK_ORDER_STATUS_LABELS[w.status]}
                        </span>
                      ) : (
                      <select
                        aria-label={`Status for ${w.poId}`}
                        value={w.status}
                        disabled={updateStatus.isPending}
                        onChange={(e) =>
                          setPendingStatus({ workOrder: w, status: e.target.value as WorkOrderStatus })
                        }
                        className={`rounded-full border-0 px-2.5 py-1 text-xs font-semibold outline-none ${STATUS_STYLES[w.status]}`}
                      >
                        {WORK_ORDER_STATUS_VALUES.map((s) => (
                          <option key={s} value={s}>
                            {WORK_ORDER_STATUS_LABELS[s]}
                          </option>
                        ))}
                      </select>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center justify-end gap-2">
                        {isSupervisor ? (
                          (() => {
                            // Supervisors only advance a work order to "Tasks Completed" (one-way), after setting the cleaners share.
                            const completedIdx = WORK_ORDER_STATUS_VALUES.indexOf("TASKS_COMPLETED");
                            const isCompleted = WORK_ORDER_STATUS_VALUES.indexOf(w.status) >= completedIdx;
                            return (
                              <>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={isCompleted}
                                disabled={isCompleted || updateStatus.isPending}
                                onClick={() => {
                                  setBanner(null);
                                  setShares({ workOrder: w, complete: true });
                                }}
                                title={isCompleted ? "Tasks already marked completed" : "Mark tasks completed"}
                                className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                                  isCompleted
                                    ? "cursor-default bg-teal-100 text-teal-700"
                                    : "bg-grey-100 text-grey-600 hover:bg-teal-50 hover:text-teal-700"
                                }`}
                              >
                                <span
                                  className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                                    isCompleted ? "bg-teal-500" : "bg-grey-300"
                                  }`}
                                >
                                  <span
                                    className={`inline-block h-3 w-3 rounded-full bg-white shadow transition-transform ${
                                      isCompleted ? "translate-x-3.5" : "translate-x-0.5"
                                    }`}
                                  />
                                </span>
                                {isCompleted ? "Tasks completed" : "Mark completed"}
                              </button>
                              <RowMenu
                                label={`Actions for ${w.poId}`}
                                items={[
                                  { label: "View details", icon: Eye, onClick: () => setDetail(w) },
                                  ...(w.outsourceCompanyId ? [] : [{
                                    label: "Cleaners share",
                                    icon: Wallet,
                                    onClick: () => setShares({ workOrder: w, complete: false }),
                                  }]),
                                ]}
                              />
                              </>
                            );
                          })()
                        ) : (
                        <RowMenu
                          label={`Actions for ${w.poId}`}
                          items={[
                            { label: "View details", icon: Eye, onClick: () => setDetail(w) },
                            ...(setup.byId.has(w.id)
                              ? [{ label: "Setup checklist", icon: ListChecks, onClick: () => setChecklist(w) }]
                              : []),
                            {
                              label: "Add tasks",
                              icon: ListPlus,
                              onClick: () => {
                                setBanner(null);
                                setAddTasks(w);
                              },
                            },
                            {
                              label: "Edit work order",
                              icon: Pencil,
                              onClick: () => {
                                setBanner(null);
                                setFormModal({ workOrder: w });
                              },
                            },
                            ...(w.outsourceCompanyId ? [] : [{
                              label: "Assign cleaners",
                              icon: Users,
                              onClick: () => setManage({ workOrder: w, kind: "cleaner" }),
                            }]),
                            {
                              label: "Assign supervisors",
                              icon: UserCog,
                              onClick: () => setManage({ workOrder: w, kind: "supervisor" }),
                            },
                            ...(w.outsourceCompanyId ? [] : [{
                              label: "Review cleaners share",
                              icon: Wallet,
                              onClick: () => setShares({ workOrder: w, complete: false }),
                            }]),
                            ...(canBill
                              ? [
                                  {
                                    label: "Client amount",
                                    icon: DollarSign,
                                    onClick: () => setBilling({ workOrder: w, view: "amount" }),
                                  },
                                  {
                                    label: `Send ${WORK_ORDER_DOCUMENT_LABELS[sendableDocument(w.status)].toLowerCase()}`,
                                    icon: Send,
                                    onClick: () => setBilling({ workOrder: w, view: "send", type: sendableDocument(w.status) }),
                                  },
                                  ...(canQuoteOutsource(w)
                                    ? [
                                        {
                                          label: "Send outsource quotation",
                                          icon: Handshake,
                                          onClick: () => setBilling({ workOrder: w, view: "send", type: "OUTSOURCE_QUOTATION" }),
                                        },
                                        {
                                          label: "Email job to outsource company",
                                          icon: Mail,
                                          onClick: () => {
                                            setBanner(null);
                                            emailCompany.reset();
                                            setPendingEmail(w);
                                          },
                                        },
                                      ]
                                    : []),
                                  {
                                    label: "Quotations & invoices",
                                    icon: Files,
                                    onClick: () => setBilling({ workOrder: w, view: "documents" }),
                                  },
                                  {
                                    label: "View audit log",
                                    icon: History,
                                    onClick: () => setBilling({ workOrder: w, view: "audit" }),
                                  },
                                ]
                              : []),
                            {
                              label: "Remove",
                              icon: Trash2,
                              destructive: true,
                              onClick: () => setPendingDelete(w),
                            },
                          ]}
                        />
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <TablePagination
            page={currentPage}
            pageSize={pageSize}
            totalItems={workOrders.length}
            onPageChange={setPage}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPage(1);
            }}
          />
          </>
        ) : (
          <EmptyState
            title="No work orders yet"
            description="Create one when a client requests out-of-scope work at a site."
          />
        )}
      </div>

      <WorkOrderFormModal
        key={formModal?.workOrder?.id ?? "new"}
        open={!!formModal}
        onClose={() => setFormModal(null)}
        workOrder={formModal?.workOrder ?? null}
        onCreated={(created) => {
          setBanner({ kind: "success", text: `Work order ${created.poId} created. Assign cleaners and add tasks.` });
          setPromptAddTasks(created);
        }}
        onUpdated={(poId) => setBanner({ kind: "success", text: `Work order ${poId} updated.` })}
      />

      <WorkOrderDetailModal open={!!detail} onClose={() => setDetail(null)} workOrder={detail} />

      <WorkOrderProfilesModal
        open={!!manage}
        onClose={() => setManage(null)}
        workOrder={manage?.workOrder ?? null}
        kind={manage?.kind ?? "cleaner"}
      />

      {shares && (
        <WorkOrderSharesModal
          workOrderId={shares.workOrder.id}
          poId={shares.workOrder.poId}
          completeTasks={shares.complete}
          onClose={() => setShares(null)}
          onCompleted={() =>
            setBanner({
              kind: "success",
              text: `Work order ${shares.workOrder.poId} tasks completed — company admins and client service managers have been notified.`,
            })
          }
        />
      )}
      {checklist && checklistProgress && (
        <SetupChecklistModal
          name={`Work order ${checklist.poId}`}
          noun="work order"
          progress={checklistProgress}
          fix={(key) => fixWorkOrder(checklist, key)}
          onClose={() => setChecklist(null)}
        />
      )}
      {billing?.view === "outsourceAmount" && (
        <OutsourceAmountModal workOrderId={billing.workOrder.id} poId={billing.workOrder.poId} onClose={() => setBilling(null)} />
      )}
      {billing?.view === "amount" && (
        <WorkOrderBillingModal workOrderId={billing.workOrder.id} poId={billing.workOrder.poId} onClose={() => setBilling(null)} />
      )}
      {billing?.view === "send" && subject && (
        <WorkOrderSendModal
          subject={subject}
          type={billing.type}
          onClose={() => setBilling(null)}
          onViewSent={() => setBilling({ workOrder: billing.workOrder, view: "documents" })}
          onEdit={() => {
            setBilling(null);
            setFormModal({ workOrder: billing.workOrder });
          }}
        />
      )}
      {billing?.view === "documents" && subject && (
        <WorkOrderDocumentsModal
          subject={subject}
          sendable={[sendableDocument(billing.workOrder.status), ...(canQuoteOutsource(billing.workOrder) ? (["OUTSOURCE_QUOTATION"] as const) : [])]}
          onSend={(type) => setBilling({ workOrder: billing.workOrder, view: "send", type })}
          onClose={() => setBilling(null)}
        />
      )}
      {billing?.view === "audit" && subject && <WorkOrderAuditModal subject={subject} onClose={() => setBilling(null)} />}

      <ConfirmDialog
        open={!!pendingEmail}
        tone="primary"
        title="Email the job details"
        description={
          pendingEmail
            ? `Email ${pendingEmail.outsourceCompanyName} the current details of work order ${pendingEmail.poId}? No amounts are included.`
            : ""
        }
        confirmLabel="Send email"
        isPending={emailCompany.isPending}
        error={emailCompany.isError ? getErrorMessage(emailCompany.error) : undefined}
        onConfirm={() => {
          if (!pendingEmail) return;
          emailCompany.mutate(pendingEmail.id, {
            onSuccess: () => {
              setBanner({ kind: "success", text: `Job details of ${pendingEmail.poId} emailed to ${pendingEmail.outsourceCompanyName}.` });
              setPendingEmail(null);
            },
          });
        }}
        onClose={() => {
          if (!emailCompany.isPending) setPendingEmail(null);
        }}
      />

      {addTasksConfig && (
        <NewAssignmentModal
          open={!!addTasks}
          onClose={() => setAddTasks(null)}
          workOrderMode={addTasksConfig}
          onCreated={() => {
            const siteId = addTasks?.siteId;
            setAddTasks(null);
            // After adding the work order's tasks, jump to Operations focused on that site.
            if (siteId) {
              router.push(`/admin/workforce?tab=operations&site=${siteId}`);
            }
          }}
        />
      )}

      <ConfirmDialog
        open={!!promptAddTasks}
        tone="primary"
        title="Add tasks to work order?"
        description={
          promptAddTasks
            ? `Work order ${promptAddTasks.poId} was created. Do you want to add its tasks now?`
            : ""
        }
        confirmLabel="Add tasks"
        onConfirm={() => {
          setAddTasks(promptAddTasks);
          setPromptAddTasks(null);
        }}
        onClose={() => setPromptAddTasks(null)}
      />

      <ConfirmDialog
        open={!!pendingDelete}
        title="Remove work order"
        description={
          pendingDelete
            ? `Remove work order "${pendingDelete.poId}"? Its scheduled tasks will be removed too.`
            : ""
        }
        confirmLabel="Remove"
        isPending={deleteWorkOrder.isPending}
        error={deleteWorkOrder.isError ? getErrorMessage(deleteWorkOrder.error) : undefined}
        onConfirm={confirmDelete}
        onClose={() => {
          if (deleteWorkOrder.isPending) return;
          setPendingDelete(null);
        }}
      />

      <ConfirmDialog
        open={!!pendingStatus}
        tone={shareBlocked ? "primary" : "danger"}
        title={shareBlocked ? "Final cleaners share required" : "Change work order status"}
        description={
          pendingStatus
            ? shareBlocked
              ? `Before moving work order "${pendingStatus.workOrder.poId}" to ${WORK_ORDER_STATUS_LABELS[pendingStatus.status]}, set the final ${shareUnit} for each assigned cleaner and approve it.`
              : pendingStatus.status === "PENDING_REVIEW"
              ? `Mark work order "${pendingStatus.workOrder.poId}" as Client Review Pending? The client will be emailed and notified to review and give feedback.`
              : pendingStatus.status === "TASKS_COMPLETED"
                ? `Mark work order "${pendingStatus.workOrder.poId}" as Tasks Completed? Company admins and client service managers will be emailed and notified to send it to the client for review.`
                : `Change work order "${pendingStatus.workOrder.poId}" status to ${WORK_ORDER_STATUS_LABELS[pendingStatus.status]}?`
            : ""
        }
        confirmLabel={shareBlocked ? "Review cleaners share" : "Yes, continue"}
        isPending={updateStatus.isPending || (needsFinalShare && shareCheck.isLoading)}
        error={updateStatus.isError ? getErrorMessage(updateStatus.error) : undefined}
        onConfirm={confirmStatusChange}
        onClose={() => {
          if (updateStatus.isPending) return;
          setPendingStatus(null);
        }}
      />
    </>
  );
}

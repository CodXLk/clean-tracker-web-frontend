"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Calendar, ListChecks, Hash, X, ChevronLeft, ChevronRight, ImageOff, DollarSign } from "lucide-react";
import { Modal } from "@/components/shared/Modal";
import { SeeLocationButton } from "@/components/maps/SeeLocationButton";
import { useCertificateLabels } from "@/features/users/hooks/useCertificateTypes";
import { useMe } from "@/features/auth/hooks/useMe";
import { COMPANY_MANAGER_ROLES } from "@/features/users/lib/permissions";
import { useWorkOrder } from "@/features/work-orders/hooks/useWorkOrders";
import { canManageWorkOrderBilling, formatAud } from "@/features/work-orders/lib/billing";
import { OutsourceSummary } from "@/features/work-orders/components/OutsourceSummary";
import { WorkOrderBillingSummary } from "@/features/work-orders/components/WorkOrderBillingSummary";
import { WorkOrderSharesSection } from "@/features/work-orders/components/WorkOrderSharesPanel";
import { ClientReviewList } from "@/features/work-orders/components/ClientWorkOrderReview";
import {
  WORK_ORDER_STATUS_LABELS,
  type WorkOrder,
  type WorkOrderStatus,
} from "@/features/work-orders/schemas/workOrder.schema";
import { formatDate } from "@/lib/utils/format";

/** e.g. "Wed 25/11/2026". */
function dayLabel(value: string): string {
  return `${formatDate(value, { weekday: "short" })} ${formatDate(value)}`;
}

function formatPrice(wo: WorkOrder): string {
  if (wo.priceAmount == null || !wo.priceType) return "—";
  const amount = formatAud(wo.priceAmount);
  return wo.priceType === "RATE_PER_HOUR" ? `${amount}/hr` : amount;
}

/** An allocated amount (interpreted per its own type), or "—" when not set. */
function formatAmount(value: number | null | undefined, type: WorkOrder["cleaningAllocatedType"]): string {
  if (value == null) return "—";
  const amount = value.toLocaleString(undefined, { style: "currency", currency: "AUD" });
  return type === "RATE_PER_HOUR" ? `${amount}/hr` : amount;
}

/** Compact span of the dates a work order has tasks on. */
function formatDates(dates?: string[] | null): string {
  if (!dates || dates.length === 0) return "—";
  const sorted = [...dates].sort();
  const first = dayLabel(sorted[0]);
  if (sorted.length === 1) return first;
  return `${first} → ${dayLabel(sorted[sorted.length - 1])}`;
}

function photoUrl(photoId: string): string {
  return `/api/work-orders/photos/${photoId}`;
}

const STATUS_STYLES: Record<WorkOrderStatus, string> = {
  PENDING: "bg-grey-100 text-grey-600",
  APPROVED: "bg-blue-100 text-blue-700",
  ONGOING: "bg-amber-100 text-amber-700",
  TASKS_COMPLETED: "bg-teal-100 text-teal-700",
  PENDING_REVIEW: "bg-purple-100 text-purple-700",
  COMPLETED: "bg-success/10 text-success",
};

interface WorkOrderDetailModalProps {
  open: boolean;
  onClose: () => void;
  workOrder: WorkOrder | null;
}

export function WorkOrderDetailModal({ open, onClose, workOrder }: WorkOrderDetailModalProps) {
  const [lightbox, setLightbox] = useState<number | null>(null);
  const certLabel = useCertificateLabels();
  const me = useMe();
  const currentWorkOrder = useWorkOrder(open ? workOrder?.id : undefined);
  // What cleaners and supervisors are allocated is company-admin/super-admin only.
  const canViewPricing = !!me.data && COMPANY_MANAGER_ROLES.has(me.data.role);
  const canViewClientAmount = canManageWorkOrderBilling(me.data?.role);
  if (!workOrder) return null;

  const photos = currentWorkOrder.data?.photos ?? workOrder.photos;
  const address = (currentWorkOrder.data ?? workOrder).location?.address;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Work order ${workOrder.poId}`}
      description={workOrder.siteName ?? undefined}
      maxWidthClassName="max-w-2xl"
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${STATUS_STYLES[workOrder.status]}`}>
            {WORK_ORDER_STATUS_LABELS[workOrder.status]}
          </span>
          {(currentWorkOrder.data ?? workOrder).changesRequested && (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-700">
              Client asked for changes
            </span>
          )}
          <SeeLocationButton location={(currentWorkOrder.data ?? workOrder).location} />
          {address && <p className="w-full text-sm text-body-2">{address}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatCard icon={<Hash size={15} />} label="PO ID" value={workOrder.poId} />
          <StatCard
            icon={<Calendar size={15} />}
            label="Dates"
            value={formatDates(workOrder.taskDates)}
          />
          {canViewClientAmount && (
            <StatCard icon={<DollarSign size={15} />} label="Price excl. GST" value={formatPrice(currentWorkOrder.data ?? workOrder)} />
          )}
          <StatCard icon={<ListChecks size={15} />} label="Tasks" value={String(workOrder.taskCount)} />
        </div>

        {canViewPricing && (workOrder.cleaningAllocatedAmount != null || workOrder.supervisionAllocatedAmount != null) && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatCard
              icon={<DollarSign size={15} />}
              label="Cleaning allocated"
              value={formatAmount(workOrder.cleaningAllocatedAmount, workOrder.cleaningAllocatedType)}
            />
            <StatCard
              icon={<DollarSign size={15} />}
              label="Supervisor allocated"
              value={formatAmount(workOrder.supervisionAllocatedAmount, workOrder.supervisionAllocatedType)}
            />
          </div>
        )}

        <OutsourceSummary workOrder={currentWorkOrder.data ?? workOrder} showAmounts={canViewClientAmount} />

        <WorkOrderSharesSection workOrder={currentWorkOrder.data ?? workOrder} />

        {canViewClientAmount && <WorkOrderBillingSummary workOrderId={workOrder.id} poId={workOrder.poId} />}

        <section>
          <SectionTitle>Notes — what needs to be done</SectionTitle>
          {workOrder.description ? (
            <p className="whitespace-pre-line rounded-xl bg-grey-50 px-3.5 py-3 text-sm leading-relaxed text-on-surface">
              {workOrder.description}
            </p>
          ) : (
            <p className="rounded-xl border border-dashed border-grey-200 px-3.5 py-3 text-sm text-grey-500">
              No notes added.
            </p>
          )}
          {workOrder.startNote && (
            <p className="mt-2 whitespace-pre-line rounded-xl bg-sky-50 px-3.5 py-3 text-sm leading-relaxed text-on-surface">
              <span className="mb-0.5 block text-xs font-semibold uppercase tracking-wide text-sky-700">
                Start date note{workOrder.requestedByClient ? " from the client" : ""}
              </span>
              {workOrder.startNote}
            </p>
          )}
        </section>

        <ClientReviewList reviews={(currentWorkOrder.data ?? workOrder).clientReviews} title="Client reviews" />

        {(workOrder.requiredCertificatesAllWorkers.length > 0 ||
          workOrder.requiredCertificatesAnyWorker.length > 0) && (
          <section>
            <SectionTitle>Required certificates</SectionTitle>
            <div className="flex flex-col gap-2 rounded-xl bg-grey-50 px-3.5 py-3 text-sm text-on-surface">
              {workOrder.requiredCertificatesAllWorkers.length > 0 && (
                <p>
                  <span className="font-medium">Every worker:</span>{" "}
                  {workOrder.requiredCertificatesAllWorkers
                    .map((c) => certLabel(c))
                    .join(", ")}
                </p>
              )}
              {workOrder.requiredCertificatesAnyWorker.length > 0 && (
                <p>
                  <span className="font-medium">At least one worker:</span>{" "}
                  {workOrder.requiredCertificatesAnyWorker
                    .map((c) => certLabel(c))
                    .join(", ")}
                </p>
              )}
            </div>
          </section>
        )}

        <section>
          <SectionTitle>Photos from the client</SectionTitle>
          {photos.length === 0 ? (
            <div className="flex items-center gap-2 rounded-xl border border-dashed border-grey-200 px-3.5 py-4 text-sm text-grey-500">
              <ImageOff size={16} aria-hidden="true" />
              No photos attached.
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {photos.map((p, i) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setLightbox(i)}
                  className="group relative aspect-square overflow-hidden rounded-xl border border-grey-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoUrl(p.id)}
                    alt={p.originalFilename ?? "Work order photo"}
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-105"
                  />
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {!(currentWorkOrder.data ?? workOrder).outsourceCompanyId && (
            <SlotList
              title="Cleaner slots"
              rows={workOrder.cleanerProfiles.map((p) => ({ label: p.label, name: p.cleanerName }))}
            />
          )}
          <SlotList
            title="Supervisor slots"
            rows={workOrder.supervisorProfiles.map((p) => ({ label: p.label, name: p.supervisorName }))}
          />
        </div>
      </div>

      {lightbox !== null && photos[lightbox] && (
        <Lightbox
          photos={photos.map((p) => ({ id: p.id, name: p.originalFilename ?? undefined }))}
          index={lightbox}
          onIndexChange={setLightbox}
          onClose={() => setLightbox(null)}
        />
      )}
    </Modal>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-grey-500">{children}</p>;
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-grey-200 bg-white px-3 py-2.5">
      <div className="mb-0.5 flex items-center gap-1.5 text-grey-500">
        {icon}
        <span className="text-[10px] font-semibold uppercase tracking-wide">{label}</span>
      </div>
      <p className="truncate text-sm font-semibold text-on-surface" title={value}>
        {value}
      </p>
    </div>
  );
}

function SlotList({ title, rows }: { title: string; rows: Array<{ label: string; name?: string | null }> }) {
  return (
    <div>
      <SectionTitle>{title}</SectionTitle>
      <ul className="flex flex-col gap-1">
        {rows.length === 0 && (
          <li className="rounded-lg bg-grey-50 px-2.5 py-1.5 text-sm text-grey-500">None</li>
        )}
        {rows.map((r, i) => (
          <li key={i} className="flex items-center justify-between gap-2 rounded-lg bg-grey-50 px-2.5 py-1.5">
            <span className="text-sm text-on-surface">{r.label}</span>
            <span className={`shrink-0 text-xs ${r.name ? "font-medium text-on-surface" : "text-grey-400"}`}>
              {r.name ?? "Unassigned"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Full-screen photo viewer with prev/next navigation. */
function Lightbox({
  photos,
  index,
  onIndexChange,
  onClose,
}: {
  photos: Array<{ id: string; name?: string }>;
  index: number;
  onIndexChange: (i: number) => void;
  onClose: () => void;
}) {
  const current = photos[index]!;
  const many = photos.length > 1;
  const go = (delta: number) => onIndexChange((index + delta + photos.length) % photos.length);

  if (typeof document === "undefined") return null;
  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Photo viewer"
      onClick={onClose}
      onKeyDown={(e) => {
        if (e.key === "Escape") onClose();
        if (many && e.key === "ArrowLeft") go(-1);
        if (many && e.key === "ArrowRight") go(1);
      }}
      tabIndex={-1}
    >
      <button
        type="button"
        aria-label="Close"
        onClick={onClose}
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
      >
        <X size={20} aria-hidden="true" />
      </button>

      {many && (
        <button
          type="button"
          aria-label="Previous photo"
          onClick={(e) => { e.stopPropagation(); go(-1); }}
          className="absolute left-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
        >
          <ChevronLeft size={24} aria-hidden="true" />
        </button>
      )}

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={photoUrl(current.id)}
        alt={current.name ?? "Work order photo"}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[85vh] max-w-[90vw] rounded-lg object-contain shadow-2xl"
      />

      {many && (
        <button
          type="button"
          aria-label="Next photo"
          onClick={(e) => { e.stopPropagation(); go(1); }}
          className="absolute right-4 flex h-11 w-11 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
        >
          <ChevronRight size={24} aria-hidden="true" />
        </button>
      )}

      {many && (
        <span className="absolute bottom-5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white">
          {index + 1} / {photos.length}
        </span>
      )}
    </div>,
    document.body,
  );
}


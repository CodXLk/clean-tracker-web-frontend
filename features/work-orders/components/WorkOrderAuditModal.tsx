"use client";

import { useMemo, useState } from "react";
import { Modal } from "@/components/shared/Modal";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { useAuditLog } from "@/features/work-orders/hooks/useWorkOrderBilling";
import { roleText } from "@/features/work-orders/lib/billing";
import { subjectName, type DocumentSubject } from "@/features/work-orders/lib/documentSubject";
import {
  WORK_ORDER_AUDIT_CATEGORIES,
  WORK_ORDER_AUDIT_LABELS,
  type WorkOrderAuditCategory,
  type WorkOrderAuditEvent,
} from "@/features/work-orders/schemas/workOrderBilling.schema";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";

/** Who changed what on a work order or site invoice, and when. Management only. */
export function WorkOrderAuditModal({ subject, onClose }: { subject: DocumentSubject; onClose: () => void }) {
  const log = useAuditLog(subject);
  const [filter, setFilter] = useState<WorkOrderAuditCategory | null>(null);

  const present = useMemo(() => new Set(log.data?.flatMap((e) => e.changes.map((c) => c.category))), [log.data]);
  const events = useMemo(
    () => (log.data ?? [])
      .map((e) => (filter ? { ...e, changes: e.changes.filter((c) => c.category === filter) } : e))
      .filter((e) => e.changes.length > 0),
    [log.data, filter],
  );

  return (
    <Modal open onClose={onClose} title="Audit log" description={`${subjectName(subject)}: every change, newest first`} maxWidthClassName="max-w-2xl">
      {log.isLoading ? (
        <div className="flex justify-center py-12"><LoadingSpinner /></div>
      ) : log.isError ? (
        <p role="alert" className="text-sm font-medium text-error">{getErrorMessage(log.error)}</p>
      ) : events.length === 0 && !filter ? (
        <p className="rounded-xl border border-dashed border-grey-300 px-4 py-8 text-center text-sm text-body-2">
          No changes recorded yet. Changes from now on will appear here.
        </p>
      ) : (
        <div className="flex flex-col gap-5">
          <div role="group" aria-label="Show" className="flex flex-wrap gap-2">
            {[null, ...WORK_ORDER_AUDIT_CATEGORIES.filter((c) => present.has(c))].map((c) => (
              <button
                key={c ?? "all"}
                type="button"
                aria-pressed={filter === c}
                onClick={() => setFilter(c)}
                className={cn(
                  "rounded-full border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                  filter === c ? "border-primary bg-primary/10 text-primary-variant" : "border-grey-300 text-on-surface hover:bg-grey-100",
                )}
              >
                {c ? WORK_ORDER_AUDIT_LABELS[c] : "All"}
              </button>
            ))}
          </div>
          <ol className="flex flex-col divide-y divide-line">
            {events.map((e) => <AuditEvent key={e.id} event={e} />)}
          </ol>
        </div>
      )}
    </Modal>
  );
}

function AuditEvent({ event }: { event: WorkOrderAuditEvent }) {
  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <p className="flex flex-wrap items-baseline justify-between gap-x-3 text-sm">
        <span className="font-semibold text-on-surface">
          {event.changedBy ?? "Unknown"}
          {event.changedByRole && <span className="font-normal text-grey-600"> · {roleText(event.changedByRole)}</span>}
        </span>
        <time dateTime={event.changedAt} className="text-xs text-grey-600">{formatDateTime(event.changedAt)}</time>
      </p>
      <dl className="mt-2 flex flex-col gap-2.5">
        {event.changes.map((c, i) => (
          <div key={`${c.item}-${i}`} className="text-sm">
            <dt className="break-words text-xs font-medium text-grey-700">{c.item}</dt>
            <dd className="mt-0.5 whitespace-pre-line break-words text-on-surface">
              {c.before != null && (
                <span className="text-grey-600 line-through decoration-grey-400"><span className="sr-only">From </span>{c.before}</span>
              )}
              {c.before != null && <span aria-hidden="true" className="px-1.5 text-grey-500">→</span>}
              <span className={cn("font-medium", c.after == null && "text-error")}><span className="sr-only">to </span>{c.after ?? "Removed"}</span>
            </dd>
          </div>
        ))}
      </dl>
    </li>
  );
}

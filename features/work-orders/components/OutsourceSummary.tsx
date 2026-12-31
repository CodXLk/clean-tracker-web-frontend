"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { clientAmountText, formatAud } from "@/features/work-orders/lib/billing";
import type { WorkOrder } from "@/features/work-orders/schemas/workOrder.schema";
import { formatDateTime } from "@/lib/utils/format";
import { OutsourceAmountModal } from "./OutsourceAmountModal";

/** Who a work order is outsourced to and, for management, what the client pays next to what the company is paid. */
export function OutsourceSummary({ workOrder, showAmounts }: { workOrder: WorkOrder; showAmounts: boolean }) {
  const [editing, setEditing] = useState(false);
  if (!workOrder.outsourceCompanyId) return null;
  const unset = workOrder.outsourceAmount == null;
  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-grey-600">Outsourced</h3>
        {showAmounts && (
          <button type="button" onClick={() => setEditing(true)}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-primary-variant transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <Pencil size={13} aria-hidden="true" /> {unset ? "Set outsource amount" : "Edit outsource amount"}
          </button>
        )}
      </div>
      <div className="rounded-xl border border-line px-4 py-3">
        <p className="break-words text-sm font-semibold text-on-surface">{workOrder.outsourceCompanyName}</p>
        <p className="mt-0.5 text-xs text-grey-600">
          {workOrder.outsourceEmailedAt
            ? `Job details emailed ${formatDateTime(workOrder.outsourceEmailedAt)}`
            : "The company hasn't been emailed the job details yet"}
        </p>
        {showAmounts && (
          <dl className="mt-3 grid grid-cols-2 gap-4 border-t border-line pt-3">
            <div>
              <dt className="text-xs text-grey-600">Client amount, excl. GST</dt>
              <dd className="mt-0.5 text-base font-semibold text-on-surface">{clientAmountText(workOrder)}</dd>
            </div>
            <div>
              <dt className="text-xs text-grey-600">Outsource amount, excl. GST</dt>
              <dd className="mt-0.5 text-base font-semibold text-on-surface">{unset ? "Not set" : formatAud(workOrder.outsourceAmount)}</dd>
            </div>
          </dl>
        )}
      </div>
      {editing && (
        <OutsourceAmountModal workOrderId={workOrder.id} poId={workOrder.poId} onClose={() => setEditing(false)} />
      )}
    </section>
  );
}

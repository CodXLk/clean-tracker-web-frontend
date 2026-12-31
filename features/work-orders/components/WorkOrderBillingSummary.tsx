"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { useWorkOrderBilling } from "@/features/work-orders/hooks/useWorkOrderBilling";
import { formatAud } from "@/features/work-orders/lib/billing";
import { CollapsibleSection } from "./CollapsibleSection";
import { Notice, WorkOrderBillingModal, WorkOrderTotals } from "./WorkOrderBillingModal";

/** The client amount on a work order's details, with its breakdown by task when there is one. Management only. */
export function WorkOrderBillingSummary({ workOrderId, poId }: { workOrderId: string; poId: string }) {
  const { data: billing, error, isLoading } = useWorkOrderBilling(workOrderId);
  const [editing, setEditing] = useState<"amount" | "breakdown" | null>(null);
  const unset = billing?.clientAmount == null;

  return (
    <section>
      <div className="mb-2 flex items-center justify-between gap-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-grey-600">Client amount</h3>
        {billing && (
          <button type="button" onClick={() => setEditing("amount")}
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-primary-variant transition-colors hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            <Pencil size={13} aria-hidden="true" /> {unset ? "Set amount" : "Edit"}
          </button>
        )}
      </div>
      <div className="flex flex-col gap-2">
      <div className="rounded-xl border border-line px-4 py-3">
        {isLoading ? (
          <div className="flex justify-center py-4"><LoadingSpinner /></div>
        ) : !billing ? (
          <p role="alert" className="text-sm font-medium text-error">{getErrorMessage(error)}</p>
        ) : unset ? (
          <p className="text-sm text-body-2">Not set yet. It&apos;s needed before a quotation or invoice can be sent.</p>
        ) : billing.subtotal == null || billing.gst == null || billing.total == null ? (
          <p className="text-sm text-on-surface">{formatAud(billing.clientAmount)} per hour, excluding GST</p>
        ) : (
          <div className="flex flex-col gap-3">
            {billing.removed.length > 0 && (
              <Notice>
                The total still includes removed tasks: {billing.removed.map((r) => `${r.description} (${formatAud(r.amount)})`).join(", ")}.
              </Notice>
            )}
            <WorkOrderTotals subtotal={billing.subtotal} gst={billing.gst} total={billing.total} />
          </div>
        )}
      </div>
      {billing && billing.tasks.length > 0 && (
        <CollapsibleSection
          title="Breakdown by task"
          summary={billing.breakdown ? `${billing.tasks.filter((t) => t.amount != null).length} of ${billing.tasks.length} tasks priced` : "Not added"}
        >
          {billing.breakdown ? (
            <ul className="divide-y divide-line">
              {billing.tasks.map((t) => (
                <li key={t.taskId} className="flex items-baseline justify-between gap-4 py-2 text-sm first:pt-0 last:pb-0">
                  <span className="min-w-0 break-words text-on-surface">{t.name} <span className="text-xs text-grey-600">{t.location}</span></span>
                  <span className="shrink-0 tabular-nums text-on-surface">{t.amount == null ? "Included" : formatAud(t.amount)}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-body-2">The client is charged one amount. You can give each task its own amount instead.</p>
          )}
          <button type="button" onClick={() => setEditing("breakdown")}
            className="mt-3 rounded-lg border border-grey-300 px-3 py-1.5 text-xs font-medium text-on-surface transition-colors hover:bg-grey-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
            {billing.breakdown ? "Edit breakdown" : "Add amounts by task"}
          </button>
        </CollapsibleSection>
      )}
      </div>
      {editing && (
        <WorkOrderBillingModal workOrderId={workOrderId} poId={poId} startWithBreakdown={editing === "breakdown"} onClose={() => setEditing(null)} />
      )}
    </section>
  );
}

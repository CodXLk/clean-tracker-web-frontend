"use client";

import { useState } from "react";
import { DollarSign, Files, History, Send } from "lucide-react";
import { RowMenu } from "@/features/user-management/components/RowMenu";
import { WorkOrderAuditModal } from "@/features/work-orders/components/WorkOrderAuditModal";
import { WorkOrderBillingModal } from "@/features/work-orders/components/WorkOrderBillingModal";
import { WorkOrderDocumentsModal } from "@/features/work-orders/components/WorkOrderDocumentsModal";
import { WorkOrderFormModal } from "@/features/work-orders/components/WorkOrderFormModal";
import { WorkOrderSendModal } from "@/features/work-orders/components/WorkOrderSendModal";
import { useWorkOrder } from "@/features/work-orders/hooks/useWorkOrders";
import { formatAud } from "@/features/work-orders/lib/billing";
import type { DocumentSubject } from "@/features/work-orders/lib/documentSubject";
import { WORK_ORDER_STATUS_LABELS } from "@/features/work-orders/schemas/workOrder.schema";
import { useInvoiceableOrders } from "@/features/client-invoices/hooks/useClientInvoices";
import { orderInvoiceState } from "@/features/client-invoices/lib/clientInvoices";
import type { InvoiceableOrder } from "@/features/client-invoices/schemas/clientInvoice.schema";
import { formatDateTime } from "@/lib/utils/format";
import { InvoiceList } from "./InvoiceList";
import { InvoiceStateBadge } from "./InvoiceStateBadge";

const STATES = ["Not sent", "Changed since sent", "Sent"];
const searchText = (o: InvoiceableOrder) => `${o.poId} ${o.siteName} ${o.clientName}`;
const stateOf = (o: InvoiceableOrder) => orderInvoiceState(o).label;

/** Work orders whose tasks are completed, and the invoice their client was last sent. */
export function WorkOrderInvoices() {
  const orders = useInvoiceableOrders();
  const [open, setOpen] = useState<{ order: InvoiceableOrder; view: "send" | "amount" | "documents" | "audit" | "form" } | null>(null);
  const editing = useWorkOrder(open?.view === "form" ? open.order.workOrderId : undefined);
  const subject: DocumentSubject | null = open && { kind: "workOrder", id: open.order.workOrderId, poId: open.order.poId };
  const close = () => setOpen(null);

  return (
    <>
      <InvoiceList
        rows={orders.data}
        loading={orders.isLoading}
        error={orders.error}
        searchText={searchText}
        searchPlaceholder="Search by PO ID, site or client…"
        states={STATES}
        stateOf={stateOf}
        columns={["PO ID", "Site", "Work order", "Client amount excl. GST", "Invoice"]}
        empty="No work orders to invoice yet. They appear here once their tasks are completed."
        renderRow={(o) => (
          <tr key={o.workOrderId} className="border-b border-grey-100 last:border-0">
            <td className="whitespace-nowrap px-5 py-3.5 font-medium text-on-surface">{o.poId}</td>
            <td className="px-5 py-3.5 text-on-surface">
              {o.siteName}
              <span className="block text-xs text-grey-600">{o.clientName}</span>
            </td>
            <td className="px-5 py-3.5 text-grey-700">{WORK_ORDER_STATUS_LABELS[o.status]}</td>
            <td className="whitespace-nowrap px-5 py-3.5 font-medium text-on-surface">
              {o.clientAmount == null ? "Not set" : `${formatAud(o.clientAmount)}${o.priceType === "RATE_PER_HOUR" ? "/hr" : ""}`}
            </td>
            <td className="px-5 py-3.5">
              <InvoiceStateBadge order={o} />
              {o.lastInvoice && (
                <span className="mt-1 block text-xs text-grey-600">{o.lastInvoice.number}, {formatDateTime(o.lastInvoice.sentAt)}</span>
              )}
            </td>
            <td className="px-5 py-3.5">
              <div className="flex items-center justify-end gap-2">
                <button type="button" onClick={() => setOpen({ order: o, view: "send" })}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-grey-300 px-3 py-1.5 text-xs font-medium text-on-surface transition-colors hover:bg-grey-100">
                  <Send size={14} aria-hidden="true" /> {o.lastInvoice ? "Send again" : "Send invoice"}
                </button>
                <RowMenu
                  label={`Actions for ${o.poId}`}
                  items={[
                    { label: "Client amount", icon: DollarSign, onClick: () => setOpen({ order: o, view: "amount" }) },
                    { label: "Quotations & invoices", icon: Files, onClick: () => setOpen({ order: o, view: "documents" }) },
                    { label: "View audit log", icon: History, onClick: () => setOpen({ order: o, view: "audit" }) },
                  ]}
                />
              </div>
            </td>
          </tr>
        )}
      />

      {open?.view === "send" && (
        <WorkOrderSendModal
          subject={subject!}
          type="INVOICE"
          onClose={close}
          onViewSent={() => setOpen({ ...open, view: "documents" })}
          onEdit={() => setOpen({ ...open, view: "form" })}
        />
      )}
      {open?.view === "amount" && <WorkOrderBillingModal workOrderId={open.order.workOrderId} poId={open.order.poId} onClose={close} />}
      {open?.view === "documents" && (
        <WorkOrderDocumentsModal subject={subject!} sendable={["INVOICE"]} onSend={() => setOpen({ ...open, view: "send" })} onClose={close} />
      )}
      {open?.view === "audit" && <WorkOrderAuditModal subject={subject!} onClose={close} />}
      {open?.view === "form" && editing.data && <WorkOrderFormModal key={editing.data.id} open workOrder={editing.data} onClose={close} />}
    </>
  );
}

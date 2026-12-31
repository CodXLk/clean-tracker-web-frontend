"use client";

import { useState } from "react";
import { Ban, Eye, Files, History, Pencil, Plus, Send } from "lucide-react";
import { ConfirmDialog } from "@/features/user-management/components/ConfirmDialog";
import { RowMenu } from "@/features/user-management/components/RowMenu";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { WorkOrderAuditModal } from "@/features/work-orders/components/WorkOrderAuditModal";
import { WorkOrderDocumentsModal } from "@/features/work-orders/components/WorkOrderDocumentsModal";
import { WorkOrderSendModal } from "@/features/work-orders/components/WorkOrderSendModal";
import { formatAud } from "@/features/work-orders/lib/billing";
import type { DocumentSubject } from "@/features/work-orders/lib/documentSubject";
import { useCancelClientInvoice, useClientInvoices } from "@/features/client-invoices/hooks/useClientInvoices";
import { daysText, invoiceState } from "@/features/client-invoices/lib/clientInvoices";
import type { ClientInvoice } from "@/features/client-invoices/schemas/clientInvoice.schema";
import { formatDateTime } from "@/lib/utils/format";
import { CreateSiteInvoiceModal } from "./CreateSiteInvoiceModal";
import { InvoiceList } from "./InvoiceList";
import { InvoiceStateBadge } from "./InvoiceStateBadge";
import { SiteInvoiceModal } from "./SiteInvoiceModal";

const STATES = ["Not sent", "Changed since sent", "Sent", "Cancelled"];
const searchText = (i: ClientInvoice) => `${i.number} ${i.siteName} ${i.clientName ?? ""}`;
const stateOf = (i: ClientInvoice) => invoiceState(i).label;

/** Invoices for the regular cleaning of sites. */
export function SiteInvoices() {
  const invoices = useClientInvoices();
  const cancel = useCancelClientInvoice();
  const [creating, setCreating] = useState(false);
  const [open, setOpen] = useState<{ invoice: ClientInvoice; view: "edit" | "send" | "documents" | "audit" } | null>(null);
  const [cancelling, setCancelling] = useState<ClientInvoice | null>(null);
  // Its number changes when a sent invoice is edited.
  const current = open && (invoices.data?.find((i) => i.id === open.invoice.id) ?? open.invoice);
  const subject: DocumentSubject | null = current && { kind: "siteInvoice", id: current.id, number: current.number };
  const close = () => setOpen(null);

  return (
    <>
      <InvoiceList
        rows={invoices.data}
        loading={invoices.isLoading}
        error={invoices.error}
        searchText={searchText}
        searchPlaceholder="Search by number, site or client…"
        states={STATES}
        stateOf={stateOf}
        columns={["Number", "Site", "Period", "Total incl. GST", "Status"]}
        empty="No site invoices yet. Create the first one with “Create site invoice”."
        action={
          <button type="button" onClick={() => setCreating(true)}
            className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90">
            <Plus size={16} aria-hidden="true" /> Create site invoice
          </button>
        }
        renderRow={(i) => (
          <tr key={i.id} className="border-b border-grey-100 last:border-0">
            <td className="whitespace-nowrap px-5 py-3.5 font-medium text-on-surface">
              <button type="button" onClick={() => setOpen({ invoice: i, view: "edit" })} className="rounded text-primary hover:underline">{i.number}</button>
            </td>
            <td className="px-5 py-3.5 text-on-surface">
              {i.siteName}
              {i.clientName && <span className="block text-xs text-grey-600">{i.clientName}</span>}
            </td>
            <td className="px-5 py-3.5 text-grey-700">{daysText(i.periodFrom, i.periodTo)}</td>
            <td className="whitespace-nowrap px-5 py-3.5 font-medium text-on-surface">{formatAud(i.total)}</td>
            <td className="px-5 py-3.5">
              <InvoiceStateBadge invoice={i} />
              {i.sentAt && <span className="mt-1 block text-xs text-grey-600">{formatDateTime(i.sentAt)}</span>}
            </td>
            <td className="px-5 py-3.5 text-right">
              <RowMenu
                label={`Actions for ${i.number}`}
                items={i.status === "CANCELLED" ? [
                  { label: "View invoice", icon: Eye, onClick: () => setOpen({ invoice: i, view: "edit" }) },
                  { label: "Sent emails & PDFs", icon: Files, onClick: () => setOpen({ invoice: i, view: "documents" }) },
                  { label: "View audit log", icon: History, onClick: () => setOpen({ invoice: i, view: "audit" }) },
                ] : [
                  { label: "View or edit", icon: Pencil, onClick: () => setOpen({ invoice: i, view: "edit" }) },
                  { label: "Preview and send", icon: Send, onClick: () => setOpen({ invoice: i, view: "send" }) },
                  { label: "Sent emails & PDFs", icon: Files, onClick: () => setOpen({ invoice: i, view: "documents" }) },
                  { label: "View audit log", icon: History, onClick: () => setOpen({ invoice: i, view: "audit" }) },
                  { label: "Cancel invoice", icon: Ban, destructive: true, onClick: () => { cancel.reset(); setCancelling(i); } },
                ]}
              />
            </td>
          </tr>
        )}
      />

      {creating && (
        <CreateSiteInvoiceModal
          onClose={() => setCreating(false)}
          onSend={(invoice) => {
            setCreating(false);
            setOpen({ invoice, view: "send" });
          }}
        />
      )}
      {open?.view === "edit" && <SiteInvoiceModal invoice={current!} onClose={close} onSend={(invoice) => setOpen({ invoice, view: "send" })} />}
      {open?.view === "send" && (
        <WorkOrderSendModal
          subject={subject!}
          type="INVOICE"
          onClose={close}
          onViewSent={() => setOpen({ ...open, view: "documents" })}
          onEdit={() => setOpen({ ...open, view: "edit" })}
        />
      )}
      {open?.view === "documents" && (
        <WorkOrderDocumentsModal
          subject={subject!}
          sendable={current!.status === "CANCELLED" ? [] : ["INVOICE"]}
          onSend={() => setOpen({ ...open, view: "send" })}
          onClose={close}
        />
      )}
      {open?.view === "audit" && <WorkOrderAuditModal subject={subject!} onClose={close} />}

      <ConfirmDialog
        open={!!cancelling}
        title="Cancel invoice"
        description={cancelling
          ? `Cancel invoice ${cancelling.number} for ${cancelling.siteName}? It stays on record but can't be changed or sent any more.${
              cancelling.status === "SENT" ? " The client isn't told automatically, so let them know." : ""}`
          : ""}
        confirmLabel="Cancel invoice"
        isPending={cancel.isPending}
        error={cancel.isError ? getErrorMessage(cancel.error) : undefined}
        onConfirm={() => cancelling && cancel.mutate({ id: cancelling.id }, { onSuccess: () => setCancelling(null) })}
        onClose={() => {
          if (!cancel.isPending) setCancelling(null);
        }}
      />
    </>
  );
}

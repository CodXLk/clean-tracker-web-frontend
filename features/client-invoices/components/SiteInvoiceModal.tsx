"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { Modal } from "@/components/shared/Modal";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { Notice } from "@/features/work-orders/components/WorkOrderBillingModal";
import { useClientInvoice, useUpdateClientInvoice } from "@/features/client-invoices/hooks/useClientInvoices";
import { daysText, lineInputs, lineText } from "@/features/client-invoices/lib/clientInvoices";
import type { ClientInvoice, ClientInvoiceDetail } from "@/features/client-invoices/schemas/clientInvoice.schema";
import { formatDateTime } from "@/lib/utils/format";
import { InvoiceLines } from "./InvoiceLines";
import { InvoiceStateBadge } from "./InvoiceStateBadge";

/** A saved site invoice, whose hours or amounts can still be changed. Management only. */
export function SiteInvoiceModal({ invoice, onClose, onSend }: { invoice: ClientInvoice; onClose: () => void; onSend: (invoice: ClientInvoice) => void }) {
  const detail = useClientInvoice(invoice.id);
  const current = detail.data?.invoice ?? invoice;
  return (
    <Modal open onClose={onClose} title={`Invoice ${current.number}`} description={`${current.siteName} · ${daysText(current.periodFrom, current.periodTo)}`} maxWidthClassName="max-w-2xl">
      {detail.isError ? (
        <p role="alert" className="text-sm font-medium text-error">{getErrorMessage(detail.error)}</p>
      ) : !detail.data ? (
        <div className="flex justify-center py-12"><LoadingSpinner /></div>
      ) : (
        <Editor key={detail.data.version} detail={detail.data} onClose={onClose} onSend={onSend} />
      )}
    </Modal>
  );
}

function Editor({ detail, onClose, onSend }: { detail: ClientInvoiceDetail; onClose: () => void; onSend: (invoice: ClientInvoice) => void }) {
  const update = useUpdateClientInvoice(detail.invoice.id);
  const [values, setValues] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const { invoice, lines } = detail;
  const cancelled = invoice.status === "CANCELLED";
  const changed = lines.some((l) => values[l.dateFrom] !== undefined && values[l.dateFrom]!.trim() !== lineText(l));

  function change(dateFrom: string, value: string) {
    setProblem(null);
    setValues((prev) => ({ ...prev, [dateFrom]: value }));
  }

  function save() {
    const { input, problem: invalid } = lineInputs(lines, values);
    setProblem(invalid);
    if (!invalid) update.mutate({ version: detail.version, lines: input });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 text-sm text-body-2">
        <InvoiceStateBadge invoice={invoice} />
        {invoice.sentAt && <span>Last sent {formatDateTime(invoice.sentAt)}</span>}
      </div>
      {invoice.status === "SENT" && !cancelled && (
        <Notice tone="info">
          {invoice.changedSinceSent
            ? "The client still has the earlier version. Send the invoice again so they get this one."
            : "The client has this invoice. If you change it, it gets a new revision number and needs to be sent again."}
        </Notice>
      )}
      <InvoiceLines lines={lines} values={values} readOnly={cancelled} onChange={change} />
      {(problem || update.isError) && (
        <p role="alert" className="text-sm font-medium text-error">{problem ?? getErrorMessage(update.error)}</p>
      )}
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} disabled={update.isPending}
          className="rounded-xl border border-grey-300 px-4 py-2.5 text-sm font-medium text-on-surface transition-colors hover:bg-grey-100 disabled:opacity-60">
          Close
        </button>
        {!cancelled && (changed ? (
          <button type="button" onClick={save} disabled={update.isPending}
            className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60">
            {update.isPending ? "Saving…" : "Save changes"}
          </button>
        ) : (
          <button type="button" onClick={() => onSend(invoice)}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90">
            <Send size={15} aria-hidden="true" /> Preview and send
          </button>
        ))}
      </div>
    </div>
  );
}

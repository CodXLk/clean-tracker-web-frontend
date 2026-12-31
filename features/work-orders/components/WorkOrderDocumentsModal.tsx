"use client";

import { useState } from "react";
import { ArrowLeft, Mail } from "lucide-react";
import { Modal } from "@/components/shared/Modal";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { useSentDocuments, useWorkOrderSentEmail } from "@/features/work-orders/hooks/useWorkOrderBilling";
import { formatAud } from "@/features/work-orders/lib/billing";
import { subjectName, type DocumentSubject } from "@/features/work-orders/lib/documentSubject";
import {
  WORK_ORDER_DOCUMENT_LABELS,
  type WorkOrderDocument,
  type WorkOrderDocumentType,
} from "@/features/work-orders/schemas/workOrderBilling.schema";
import { ENDPOINTS } from "@/lib/api/endpoints";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";
import { DocumentPages, EmailFrame, PdfLinks } from "./WorkOrderDocumentView";

const STATE = {
  SENT: { label: "Sent", style: "bg-success/10 text-success" },
  FAILED: { label: "Not sent", style: "bg-error/10 text-error" },
  SENDING: { label: "Not confirmed", style: "bg-amber-100 text-amber-800" },
} as const;

const smallButton =
  "inline-flex items-center gap-1.5 rounded-lg border border-grey-300 px-3 py-1.5 text-xs font-medium text-on-surface transition-colors hover:bg-grey-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

interface WorkOrderDocumentsModalProps {
  subject: DocumentSubject;
  /** What can be sent now. */
  sendable: WorkOrderDocumentType[];
  onSend: (type: WorkOrderDocumentType) => void;
  onClose: () => void;
}

/** Every quotation and invoice emailed for a work order or site invoice, with the email and PDF exactly as sent. Management only. */
export function WorkOrderDocumentsModal({ subject, sendable, onSend, onClose }: WorkOrderDocumentsModalProps) {
  const documents = useSentDocuments(subject);
  const [open, setOpen] = useState<{ document: WorkOrderDocument; view: "email" | "pdf" } | null>(null);

  return (
    <Modal
      open
      onClose={onClose}
      title={open ? `${WORK_ORDER_DOCUMENT_LABELS[open.document.type]} ${open.document.number}` : subject.kind === "workOrder" ? "Quotations & invoices" : "Sent emails & PDFs"}
      description={open ? undefined : `${subjectName(subject)}: everything that was emailed`}
      maxWidthClassName="max-w-3xl"
    >
      {open ? (
        <SentDocument {...open} onView={(view) => setOpen({ ...open, view })} onBack={() => setOpen(null)} />
      ) : documents.isLoading ? (
        <div className="flex justify-center py-12"><LoadingSpinner /></div>
      ) : documents.isError ? (
        <p role="alert" className="text-sm font-medium text-error">{getErrorMessage(documents.error)}</p>
      ) : (
        <div className="flex flex-col gap-4">
          {documents.data?.length === 0 ? (
            <p className="rounded-xl border border-dashed border-grey-300 px-4 py-8 text-center text-sm text-body-2">
              Nothing has been sent yet.
            </p>
          ) : (
            <ul className="divide-y divide-line rounded-xl border border-line">
              {documents.data?.map((d) => (
                <li key={d.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-on-surface">
                      {WORK_ORDER_DOCUMENT_LABELS[d.type]} {d.number}
                      <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", STATE[d.state].style)}>{STATE[d.state].label}</span>
                    </p>
                    <p className="mt-0.5 text-sm text-on-surface">
                      {formatAud(d.total)} including GST <span className="text-grey-600">{subject.kind === "workOrder" && (d.itemised ? "· By task" : "· One amount")}</span>
                    </p>
                    <p className="mt-0.5 break-words text-xs text-grey-600">
                      To {d.recipient} · {formatDateTime(d.sentAt ?? d.createdAt)}{d.sentBy ? ` · by ${d.sentBy}` : ""}
                    </p>
                    {d.failureReason && <p className="mt-1 text-xs font-medium text-error">{d.failureReason} Send it again.</p>}
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2">
                    <button type="button" onClick={() => setOpen({ document: d, view: "email" })} className={smallButton}>
                      <Mail size={14} aria-hidden="true" /> Email
                    </button>
                    <PdfLinks path={pdfPath(d)} fileName={d.fileName} className={smallButton} />
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap justify-end gap-3">
            {sendable.map((type) => (
              <button key={type} type="button" onClick={() => onSend(type)}
                className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90">
                Send {WORK_ORDER_DOCUMENT_LABELS[type].toLowerCase()}
              </button>
            ))}
          </div>
        </div>
      )}
    </Modal>
  );
}

function pdfPath(document: WorkOrderDocument): string {
  return `/api${ENDPOINTS.workOrders.documentPdf(document.id)}`;
}

function SentDocument({ document, view, onView, onBack }: {
  document: WorkOrderDocument; view: "email" | "pdf"; onView: (view: "email" | "pdf") => void; onBack: () => void;
}) {
  const label = `${WORK_ORDER_DOCUMENT_LABELS[document.type]} ${document.number}`;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button type="button" onClick={onBack} className={smallButton}><ArrowLeft size={14} aria-hidden="true" /> All documents</button>
        <div className="flex flex-wrap gap-2">
          {(["email", "pdf"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => onView(v)}
              className={cn(smallButton, view === v && "border-primary bg-primary/10 text-primary-variant")}>
              {v === "email" ? "Email" : "PDF"}
            </button>
          ))}
          <PdfLinks path={pdfPath(document)} fileName={document.fileName} className={smallButton} />
        </div>
      </div>
      {view === "pdf" ? (
        <DocumentPages count={document.pageCount} label={label}
          src={(page) => `/api${ENDPOINTS.workOrders.documentPage(document.id, page)}`} />
      ) : (
        <SentEmail document={document} />
      )}
    </div>
  );
}

function SentEmail({ document }: { document: WorkOrderDocument }) {
  const email = useWorkOrderSentEmail(document.id);
  if (email.isLoading) return <div className="flex justify-center py-12"><LoadingSpinner /></div>;
  if (!email.data) return <p role="alert" className="text-sm font-medium text-error">{getErrorMessage(email.error)}</p>;
  return (
    <>
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-grey-600">To</dt><dd className="break-words text-on-surface">{document.recipient}</dd>
        <dt className="text-grey-600">Subject</dt><dd className="break-words text-on-surface">{document.subject}</dd>
      </dl>
      <EmailFrame html={email.data.emailHtml} />
    </>
  );
}

"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Pencil, Send } from "lucide-react";
import { Modal } from "@/components/shared/Modal";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { TextField } from "@/components/shared/TextField";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { useDocumentPreview, useSendDocument } from "@/features/work-orders/hooks/useWorkOrderBilling";
import { formatAud } from "@/features/work-orders/lib/billing";
import { subjectName, subjectPaths, type DocumentSubject } from "@/features/work-orders/lib/documentSubject";
import {
  WORK_ORDER_DOCUMENT_LABELS,
  type WorkOrderDocument,
  type WorkOrderDocumentPreview,
  type WorkOrderDocumentType,
} from "@/features/work-orders/schemas/workOrderBilling.schema";
import { cn } from "@/lib/utils/cn";
import { formatDateTime } from "@/lib/utils/format";
import { OutsourceAmountModal } from "./OutsourceAmountModal";
import { Notice, WorkOrderBillingModal } from "./WorkOrderBillingModal";
import { DocumentPages, EmailFrame, PdfLinks } from "./WorkOrderDocumentView";

const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;.]+$/;
const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60";
const outlineButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-grey-300 px-4 py-2.5 text-sm font-medium text-on-surface transition-colors hover:bg-grey-100 disabled:opacity-60";

interface WorkOrderSendModalProps {
  subject: DocumentSubject;
  type: WorkOrderDocumentType;
  onClose: () => void;
  onViewSent: () => void;
  /** Opens the work order's form (to describe the work), or the site invoice (to change its amounts). */
  onEdit: () => void;
}

/** Previews the email, then its PDF, then sends both to the client or the outsource company. Management only. */
export function WorkOrderSendModal({ subject, type, onClose, onViewSent, onEdit }: WorkOrderSendModalProps) {
  const [editingAmounts, setEditingAmounts] = useState(false);
  const [sent, setSent] = useState<WorkOrderDocument | null>(null);
  const [step, setStep] = useState<"email" | "document">("email");
  const [typedRecipient, setTypedRecipient] = useState<string | null>(null);
  const preview = useDocumentPreview(subject, type, !sent);
  const send = useSendDocument(subject);
  const paths = subjectPaths(subject);
  const label = WORK_ORDER_DOCUMENT_LABELS[type];
  const noun = label.toLowerCase();
  const data = preview.data;
  const recipient = typedRecipient ?? data?.recipient ?? "";

  // Closing mid-send would hide whether it went out.
  const close = () => {
    if (!send.isPending) onClose();
  };

  const changeAmounts = () => (subject.kind === "siteInvoice" ? onEdit() : setEditingAmounts(true));

  if (editingAmounts && subject.kind === "workOrder") {
    const Amounts = type === "OUTSOURCE_QUOTATION" ? OutsourceAmountModal : WorkOrderBillingModal;
    return <Amounts workOrderId={subject.id} poId={subject.poId} onClose={() => setEditingAmounts(false)} />;
  }

  function confirm(ready: ReadyPreview) {
    send.mutate(
      { type, recipient: recipient.trim(), fingerprint: ready.fingerprint },
      { onSuccess: setSent, onError: () => setStep("email") },
    );
  }

  return (
    <Modal
      open
      onClose={close}
      title={`Send ${noun}`}
      description={subjectName(subject)}
      maxWidthClassName={sent ? "max-w-md" : "max-w-3xl"}
    >
      {sent ? (
        <div className="flex flex-col items-center gap-4 py-2 text-center">
          <CheckCircle2 size={44} aria-hidden="true" className="text-success" />
          <div role="status">
            <p className="text-base font-semibold text-on-surface">{label} {sent.number} sent</p>
            <p className="mt-1 text-sm text-body-2">
              {formatAud(sent.total)} including GST, emailed to {sent.recipient}.
            </p>
          </div>
          <div className="mt-2 flex w-full flex-col gap-2 sm:flex-row sm:justify-center">
            <button type="button" onClick={onViewSent} className={outlineButton}>View sent documents</button>
            <button type="button" onClick={onClose} className={primaryButton}>Done</button>
          </div>
        </div>
      ) : preview.isError ? (
        <div className="flex flex-col items-start gap-4">
          <p role="alert" className="text-sm font-medium text-error">{getErrorMessage(preview.error)}</p>
          <button type="button" onClick={() => void preview.refetch()} className={outlineButton}>Try again</button>
        </div>
      ) : !data ? (
        <div className="flex justify-center py-16"><LoadingSpinner /></div>
      ) : !isReady(data) ? (
        <Blocked preview={data} noun={noun} onSetAmounts={changeAmounts} onEditWorkOrder={subject.kind === "workOrder" ? onEdit : undefined} onClose={onClose} />
      ) : (
        <div className="flex flex-col gap-5">
          <Steps step={step} />
          {send.isError && (
            <p role="alert" className="rounded-lg bg-error/10 px-3 py-2 text-sm font-medium text-error">{getErrorMessage(send.error)}</p>
          )}
          {data.warnings.length > 0 && (
            <Notice>
              <ul className="flex flex-col gap-1">{data.warnings.map((w) => <li key={w}>{w}</li>)}</ul>
            </Notice>
          )}
          {data.previous && data.previous.total !== data.total && (
            <Notice tone="info">
              Last sent: {WORK_ORDER_DOCUMENT_LABELS[data.previous.type].toLowerCase()} {data.previous.number} for{" "}
              {formatAud(data.previous.total)} on {formatDateTime(data.previous.sentAt)}. This {noun} is {formatAud(data.total)}.
            </Notice>
          )}

          {step === "email" ? (
            <EmailStep
              data={data}
              placeholder={type === "OUTSOURCE_QUOTATION" ? "company@example.com" : "client@example.com"}
              recipient={recipient}
              onRecipient={setTypedRecipient}
              onNext={() => {
                send.reset();
                setStep("document");
              }}
              onClose={onClose}
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-on-surface">
                  <span className="font-semibold">{label} {data.number}</span> · {formatAud(data.total)} including GST
                </p>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={changeAmounts} disabled={send.isPending} className={outlineButton}>
                    <Pencil size={15} aria-hidden="true" /> Change amounts
                  </button>
                  <PdfLinks path={`/api${paths.previewPdf(type)}`} fileName={data.fileName} className={outlineButton} />
                </div>
              </div>
              <DocumentPages
                count={data.pageCount}
                label={`${label} ${data.number}`}
                src={(page) => `/api${paths.previewPage(type, page)}&v=${data.fingerprint}`}
              />
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button type="button" onClick={() => setStep("email")} disabled={send.isPending} className={outlineButton}>
                  <ArrowLeft size={15} aria-hidden="true" /> Back to email
                </button>
                <button type="button" onClick={() => confirm(data)} disabled={send.isPending || preview.isFetching} className={primaryButton}>
                  <Send size={15} aria-hidden="true" />
                  <span className="min-w-0 break-all">{send.isPending ? "Sending…" : `Confirm and send to ${recipient.trim()}`}</span>
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}

type ReadyPreview = WorkOrderDocumentPreview & {
  number: string; emailHtml: string; email: NonNullable<WorkOrderDocumentPreview["email"]>;
  total: number; pageCount: number; fingerprint: string;
};

function isReady(p: WorkOrderDocumentPreview): p is ReadyPreview {
  return p.blockers.length === 0 && !!p.fingerprint && !!p.emailHtml && !!p.email && p.total != null && !!p.pageCount && !!p.number;
}

function EmailStep({ data, placeholder, recipient, onRecipient, onNext, onClose }: {
  data: ReadyPreview; placeholder: string; recipient: string; onRecipient: (value: string) => void; onNext: () => void; onClose: () => void;
}) {
  const [checked, setChecked] = useState(false);
  const invalid = !EMAIL.test(recipient.trim());
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        setChecked(true);
        if (!invalid) onNext();
      }}
    >
      <TextField
        label="Send to"
        name="recipient"
        type="email"
        required
        value={recipient}
        onChange={(e) => onRecipient(e.target.value)}
        error={checked && invalid ? "Enter one valid email address." : undefined}
        placeholder={placeholder}
      />
      <div>
        <p className="text-sm font-medium text-on-surface">Subject</p>
        <p className="mt-1 break-words text-sm text-body-2">{data.email.subject}</p>
      </div>
      <EmailFrame html={data.emailHtml} />
      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <button type="button" onClick={onClose} className={outlineButton}>Cancel</button>
        <button type="submit" className={primaryButton}>
          Next: check the PDF <ArrowRight size={15} aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}

function Steps({ step }: { step: "email" | "document" }) {
  const items = [
    { key: "email", label: "Email" },
    { key: "document", label: "PDF and send" },
  ] as const;
  return (
    <ol className="flex items-center gap-3 text-sm">
      {items.map((item, i) => {
        const current = item.key === step;
        const done = step === "document" && i === 0;
        return (
          <li key={item.key} aria-current={current ? "step" : undefined} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true" className="h-px w-8 bg-grey-300" />}
            <span className={cn("flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold",
              current ? "bg-primary text-white" : done ? "bg-success text-white" : "bg-grey-200 text-grey-700")}>
              {done ? <Check size={13} aria-hidden="true" /> : i + 1}
            </span>
            <span className={current ? "font-semibold text-on-surface" : "text-grey-600"}>{item.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

function Blocked({ preview, noun, onSetAmounts, onEditWorkOrder, onClose }: {
  preview: WorkOrderDocumentPreview; noun: string; onSetAmounts: () => void; onEditWorkOrder?: () => void; onClose: () => void;
}) {
  const has = (...codes: WorkOrderDocumentPreview["blockers"][number]["code"][]) => preview.blockers.some((b) => codes.includes(b.code));
  const outsource = has("NO_OUTSOURCE_AMOUNT");
  const amounts = outsource || has("NO_AMOUNT", "HOURLY_RATE", "REMOVED_TASKS");
  const description = has("NO_DESCRIPTION");
  return (
    <div className="flex flex-col gap-5">
      <Notice>
        <p className="font-semibold">Before this {noun} can be sent</p>
        <ul className="mt-1 list-disc pl-4">{preview.blockers.map((b) => <li key={b.message}>{b.message}</li>)}</ul>
      </Notice>
      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" onClick={onClose} className={outlineButton}>Close</button>
        {description && onEditWorkOrder && <button type="button" onClick={onEditWorkOrder} className={amounts ? outlineButton : primaryButton}>Edit work order</button>}
        {amounts && <button type="button" onClick={onSetAmounts} className={primaryButton}>{outsource ? "Set outsource amount" : onEditWorkOrder ? "Set client amount" : "Change amounts"}</button>}
      </div>
    </div>
  );
}

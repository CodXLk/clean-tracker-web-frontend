"use client";

import { useState } from "react";
import { MessageSquareText } from "lucide-react";
import type { InvoiceLine } from "@/features/invoices/hooks/useInvoices";
import { SupportDayModal } from "@/features/support/components/SupportDayModal";
import { supportDayOf } from "@/features/support/lib/supportLine";

/** Why support cleaners were at the site that day, with management's approval of the whole day. */
export function SupportLineNote({ line, canApprove }: { line: InvoiceLine; canApprove: boolean }) {
  const [open, setOpen] = useState(false);
  if (!line.supportNote) return null;
  return (
    <div className="mt-1 max-w-md rounded-lg bg-violet-50 px-2.5 py-2 text-xs text-violet-900">
      <p className="flex items-start gap-1.5">
        <MessageSquareText size={13} className="mt-0.5 shrink-0" aria-hidden />
        <span className="min-w-0 whitespace-pre-line break-words">{line.supportNote}</span>
      </p>
      {canApprove && line.supportPending && (
        <button type="button" onClick={() => setOpen(true)}
          className="mt-2 min-h-8 rounded-full bg-success px-3 text-xs font-semibold text-white hover:opacity-90">
          Review &amp; approve this day
        </button>
      )}
      {open && <SupportDayModal day={supportDayOf(line)} onClose={() => setOpen(false)} />}
    </div>
  );
}

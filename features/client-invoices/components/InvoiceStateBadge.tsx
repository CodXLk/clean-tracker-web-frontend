import { invoiceState, orderInvoiceState, type InvoiceTone } from "@/features/client-invoices/lib/clientInvoices";
import type { ClientInvoice, InvoiceableOrder } from "@/features/client-invoices/schemas/clientInvoice.schema";
import { cn } from "@/lib/utils/cn";

const TONES: Record<InvoiceTone, string> = {
  neutral: "bg-grey-100 text-grey-700",
  warning: "bg-amber-100 text-amber-800",
  success: "bg-success/10 text-success",
  danger: "bg-error/10 text-error",
};

/** Whether the client has the invoice as it is now. */
export function InvoiceStateBadge(props: { invoice: ClientInvoice } | { order: InvoiceableOrder }) {
  const state = "invoice" in props ? invoiceState(props.invoice) : orderInvoiceState(props.order);
  return <span className={cn("whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold", TONES[state.tone])}>{state.label}</span>;
}

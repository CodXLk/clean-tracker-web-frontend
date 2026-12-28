import type { InvoiceLine } from "@/features/invoices/hooks/useInvoices";
import type { SupportDayKey } from "@/features/support/schemas/support.schema";

/** The support day an invoice line belongs to (a fixed-price work order is approved as a whole, so it has no date). */
export function supportDayOf(line: InvoiceLine): SupportDayKey {
  if (line.workOrderId) return { workOrderId: line.workOrderId, date: line.rateType === "TOTAL" ? null : line.lineDate };
  return { siteId: line.siteId, date: line.lineDate };
}

/** What still needs doing about support days before the invoice can be approved, or null. */
export function pendingSupportText(lines: InvoiceLine[], canApprove: boolean): string | null {
  const n = lines.filter((l) => l.supportPending).length;
  if (n === 0) return null;
  return canApprove
    ? `Support cleaners worked on ${n} day(s) here. Read the reason and approve each day before approving the invoice.`
    : `Support cleaners worked on ${n} day(s) here. Management approves those hours before they are paid.`;
}

"use client";

import { WorkOrderTotals } from "@/features/work-orders/components/WorkOrderBillingModal";
import { formatAud, totals } from "@/features/work-orders/lib/billing";
import { daysText, lineAmount, lineText } from "@/features/client-invoices/lib/clientInvoices";
import type { ClientInvoiceLine } from "@/features/client-invoices/schemas/clientInvoice.schema";
import { cn } from "@/lib/utils/cn";

interface InvoiceLinesProps {
  lines: ClientInvoiceLine[];
  /** What was typed, by the line's first day. */
  values: Record<string, string>;
  onChange: (dateFrom: string, value: string) => void;
  readOnly?: boolean;
}

/** The days, weeks or months of an invoice with their hours or amounts, and the total. */
export function InvoiceLines({ lines, values, onChange, readOnly }: InvoiceLinesProps) {
  const amounts = lines.map((l) => lineAmount(l, values[l.dateFrom] ?? lineText(l)));
  const sum = totals(amounts);
  return (
    <div className="flex flex-col gap-3">
      <ul className="max-h-[42vh] divide-y divide-line overflow-y-auto rounded-xl border border-line">
        {lines.map((line, i) => {
          const text = values[line.dateFrom] ?? lineText(line);
          const invalid = Number.isNaN(amounts[i]);
          const hourly = line.period === "HOURLY";
          const when = daysText(line.dateFrom, line.dateTo);
          const changed = !readOnly && !invalid && text.trim() !== lineText(line) && amounts[i] !== line.amount;
          return (
            <li key={line.dateFrom} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-2.5">
              <div className="min-w-0">
                <p className={cn("text-sm font-medium", line.scheduled ? "text-on-surface" : "text-grey-600")}>{when}</p>
                {!line.scheduled && <p className="text-xs text-grey-600">No cleaning scheduled</p>}
                {changed && <p className="text-xs text-grey-600">Was {hourly ? `${lineText(line)} hours` : formatAud(line.amount)}</p>}
              </div>
              {readOnly ? (
                <p className="text-sm text-on-surface">
                  {hourly && <span className="text-grey-600">{line.hours} h × {formatAud(line.rate)} = </span>}
                  <span className="font-semibold">{formatAud(line.amount)}</span>
                </p>
              ) : (
                <div className="flex items-center gap-2 text-sm text-on-surface">
                  {!hourly && <span aria-hidden="true" className="text-grey-600">$</span>}
                  <input
                    aria-label={`${hourly ? "Hours" : "Amount excluding GST"} for ${when}`}
                    aria-invalid={invalid}
                    inputMode="decimal"
                    value={text}
                    onChange={(e) => onChange(line.dateFrom, e.target.value)}
                    className={cn(
                      "h-9 rounded-lg border bg-white px-2.5 text-right outline-none focus:border-primary focus:ring-2 focus:ring-primary/20",
                      hourly ? "w-20" : "w-32",
                      invalid ? "border-error" : "border-grey-300",
                    )}
                  />
                  {hourly && (
                    <>
                      <span className="text-grey-600">h × {formatAud(line.rate)}</span>
                      <span className="w-24 text-right font-semibold">{invalid ? "—" : formatAud(amounts[i])}</span>
                    </>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <WorkOrderTotals {...sum} />
    </div>
  );
}

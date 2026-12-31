import { formatAud, parseAmount } from "@/features/work-orders/lib/billing";
import type {
  ClientInvoice,
  ClientInvoiceLine,
  ClientInvoiceLineInput,
  ClientPeriod,
  InvoiceableOrder,
  InvoiceSite,
} from "@/features/client-invoices/schemas/clientInvoice.schema";
import { formatDate } from "@/lib/utils/format";

const PER: Record<ClientPeriod, string> = { HOURLY: "hour", DAILY: "day", WEEKLY: "week", MONTHLY: "month", YEARLY: "year" };

/** "$45.50 per hour, excluding GST", or null while the site has no client amount. */
export function siteRateText(site: InvoiceSite): string | null {
  return site.period && site.amount ? `${formatAud(site.amount)} per ${PER[site.period]}, excluding GST` : null;
}

// Dates are yyyy-MM-dd texts; working in UTC keeps them free of time zones.
function utc(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

function iso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(day: string, days: number): string {
  const d = utc(day);
  d.setUTCDate(d.getUTCDate() + days);
  return iso(d);
}

/** "2026-03" moved by some months. */
export function addMonths(month: string, months: number): string {
  const d = utc(`${month}-01`);
  d.setUTCMonth(d.getUTCMonth() + months);
  return iso(d).slice(0, 7);
}

export function monthEnd(month: string): string {
  return addDays(`${addMonths(month, 1)}-01`, -1);
}

export function monthText(month: string): string {
  return utc(`${month}-01`).toLocaleDateString("en-AU", { month: "long", year: "numeric", timeZone: "UTC" });
}

/** Months to choose from, two years back to one year ahead, newest first. */
export function monthOptions(today: string): { value: string; label: string }[] {
  return Array.from({ length: 37 }, (_, i) => addMonths(today.slice(0, 7), 12 - i)).map((value) => ({ value, label: monthText(value) }));
}

export function byMonth(period: ClientPeriod | null | undefined): boolean {
  return period === "MONTHLY" || period === "YEARLY";
}

/** What to suggest invoicing: whatever follows the last invoice, or else last month. */
export function suggestedPeriod(site: InvoiceSite, today: string): { from: string; to: string } {
  const from = site.invoicedTo ? addDays(site.invoicedTo, 1) : `${addMonths(today.slice(0, 7), -1)}-01`;
  if (byMonth(site.period)) return { from: `${from.slice(0, 7)}-01`, to: monthEnd(from.slice(0, 7)) };
  if (site.period === "WEEKLY") return { from, to: addDays(from, 6) };
  return { from, to: monthEnd(from.slice(0, 7)) };
}

/** "Mon 02/03/2026", "March 2026" or "02/03/2026 to 08/03/2026". */
export function daysText(from: string, to: string): string {
  if (from === to) return `${formatDate(from, { weekday: "short" })} ${formatDate(from)}`;
  if (from.endsWith("-01") && to === monthEnd(from.slice(0, 7))) return monthText(from.slice(0, 7));
  return `${formatDate(from)} to ${formatDate(to)}`;
}

/** What a line's input shows: its hours, or its amount. */
export function lineText(line: ClientInvoiceLine): string {
  return line.period === "HOURLY" ? String(line.hours ?? 0) : line.amount.toFixed(2);
}

/** The amount for what was typed, in exact cents as the server works it out; NaN when it isn't valid. */
export function lineAmount(line: ClientInvoiceLine, text: string): number {
  const clean = text.trim();
  if (line.period !== "HOURLY") return clean ? (parseAmount(clean) ?? NaN) : NaN;
  if (!/^(\d{1,4}(\.\d{0,2})?|\.\d{1,2})$/.test(clean)) return NaN;
  return Math.floor((Math.round(Number(clean) * 100) * Math.round(line.rate * 100) + 50) / 100) / 100;
}

/** What to save, or why it can't be saved. */
export function lineInputs(lines: ClientInvoiceLine[], values: Record<string, string>): { input: ClientInvoiceLineInput[]; problem: string | null } {
  const input: ClientInvoiceLineInput[] = [];
  for (const line of lines) {
    const text = values[line.dateFrom] ?? lineText(line);
    const hourly = line.period === "HOURLY";
    if (Number.isNaN(lineAmount(line, text))) {
      const when = daysText(line.dateFrom, line.dateTo);
      return {
        input: [],
        problem: hourly
          ? `Enter the hours for ${when}, e.g. 2.5. Use 0 to charge nothing.`
          : `Enter the amount for ${when} in dollars and cents, e.g. 250.00. Use 0 to charge nothing.`,
      };
    }
    input.push(hourly ? { dateFrom: line.dateFrom, hours: Number(text) } : { dateFrom: line.dateFrom, amount: parseAmount(text) ?? 0 });
  }
  return { input, problem: null };
}

export type InvoiceTone = "neutral" | "warning" | "success" | "danger";

export function invoiceState(invoice: ClientInvoice): { label: string; tone: InvoiceTone } {
  if (invoice.status === "CANCELLED") return { label: "Cancelled", tone: "danger" };
  if (invoice.status === "DRAFT") return { label: "Not sent", tone: "neutral" };
  return invoice.changedSinceSent ? { label: "Changed since sent", tone: "warning" } : { label: "Sent", tone: "success" };
}

export function orderInvoiceState(order: InvoiceableOrder): { label: string; tone: InvoiceTone } {
  if (!order.lastInvoice) return { label: "Not sent", tone: "neutral" };
  const changed = order.priceType !== "TOTAL_AMOUNT" || order.clientAmount !== order.lastInvoice.subtotal;
  return changed ? { label: "Changed since sent", tone: "warning" } : { label: "Sent", tone: "success" };
}

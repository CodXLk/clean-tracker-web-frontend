const BILLING_ROLES = new Set(["SUPER_ADMIN", "COMPANY_ADMIN", "CLIENT_SERVICE_MANAGER"]);

/** Who sees and changes client amounts, quotations, invoices and the audit log (enforced by the API). */
export function canManageWorkOrderBilling(role: string | null | undefined): boolean {
  return !!role && BILLING_ROLES.has(role);
}

const AUD = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });

/** 2200 → "$2,200.00". */
export function formatAud(amount: number | null | undefined): string {
  return amount == null ? "—" : AUD.format(amount);
}

/** A work order's client amount excluding GST: "$987.65", "$50.00 per hour" or "Not set". */
export function clientAmountText(workOrder: { priceType?: string | null; priceAmount?: number | null }): string {
  if (workOrder.priceAmount == null || !workOrder.priceType) return "Not set";
  return `${formatAud(workOrder.priceAmount)}${workOrder.priceType === "RATE_PER_HOUR" ? " per hour" : ""}`;
}

/** Reads a typed dollar amount: null when empty, NaN when it isn't a valid amount of dollars and cents. */
export function parseAmount(text: string): number | null {
  const clean = text.replace(/[$,\s]/g, "");
  if (!clean) return null;
  return /^(\d{1,10}(\.\d{0,2})?|\.\d{1,2})$/.test(clean) ? Number(clean) : NaN;
}

/** Adds up amounts and their 10% GST in whole cents, as the server does. Invalid and missing amounts count as nothing. */
export function totals(amounts: (number | null)[]): { subtotal: number; gst: number; total: number } {
  const cents = amounts.reduce<number>((sum, a) => sum + (a == null || Number.isNaN(a) ? 0 : Math.round(a * 100)), 0);
  const gst = Math.round(cents / 10);
  return { subtotal: cents / 100, gst: gst / 100, total: (cents + gst) / 100 };
}

/** What is left of the client amount after the tasks' amounts, in exact cents; negative when they add up to more. */
export function leftToAssign(clientAmount: number, amounts: (number | null)[]): number {
  return (Math.round(clientAmount * 100) - Math.round(totals(amounts).subtotal * 100)) / 100;
}

/** Why a breakdown by task can't be saved: its amounts must add up to the client amount excluding GST. */
export function breakdownProblem(clientAmount: number | null, amounts: (number | null)[]): string | null {
  if (clientAmount == null) return "Enter the client amount that the tasks add up to.";
  if (Number.isNaN(clientAmount) || amounts.some((a) => Number.isNaN(a))) {
    return "Enter amounts in dollars and cents, e.g. 250.00.";
  }
  const left = leftToAssign(clientAmount, amounts);
  if (left === 0) return null;
  return `The task amounts must add up to the client amount of ${formatAud(clientAmount)}, excluding GST. ${
    left > 0 ? `${formatAud(left)} is not assigned to a task yet.` : `They are ${formatAud(-left)} over.`
  }`;
}

/** The amount as it reads in an input: 350 → "350.00". */
export function amountText(amount: number | null | undefined): string {
  return amount == null ? "" : amount.toFixed(2);
}

/** COMPANY_ADMIN → "Company admin". */
export function roleText(role: string | null | undefined): string {
  if (!role) return "";
  const words = role.replaceAll("_", " ").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

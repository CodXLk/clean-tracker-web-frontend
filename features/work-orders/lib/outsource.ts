import { parseAmount } from "@/features/work-orders/lib/billing";
import type { OutsourceInput, WorkOrder } from "@/features/work-orders/schemas/workOrder.schema";

const EMAIL = /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;.]+$/;

/** The outsourcing part of the work order form. */
export interface OutsourceDraft {
  enabled: boolean;
  companyId: string;
  /** Null until it's edited; the company's saved address is shown then. */
  email: string | null;
  amount: string;
  cleaners: number;
  supervisors: number;
}

export function outsourceDraft(workOrder?: WorkOrder | null): OutsourceDraft {
  return {
    enabled: !!workOrder?.outsourceCompanyId,
    companyId: workOrder?.outsourceCompanyId ?? "",
    email: null,
    amount: workOrder?.outsourceAmount != null ? workOrder.outsourceAmount.toFixed(2) : "",
    cleaners: 1,
    supervisors: 1,
  };
}

/** Why it can't be saved. {@code savedEmail}: the selected company's address. */
export function outsourceProblem(draft: OutsourceDraft, savedEmail: string | null | undefined): string | null {
  if (!draft.enabled) return null;
  if (!draft.companyId) return "Select the outsource company.";
  const email = (draft.email ?? savedEmail ?? "").trim();
  if (!email) return "Enter the outsource company's email address, so the work order can be sent to them.";
  if (!EMAIL.test(email)) return "Enter one valid email address for the outsource company.";
  if (Number.isNaN(parseAmount(draft.amount))) return "Enter the outsource amount in dollars and cents, e.g. 500.00.";
  return null;
}

/** What to send when saving: nothing when it wasn't changed, so an old form can't undo someone else's change. */
export function outsourceInput(draft: OutsourceDraft, workOrder?: WorkOrder | null): OutsourceInput {
  const before = outsourceDraft(workOrder);
  if (!draft.enabled) return before.enabled ? { outsourceEnabled: false } : {};
  const changed = !before.enabled || draft.companyId !== before.companyId || draft.email != null || parseAmount(draft.amount) !== parseAmount(before.amount);
  if (!changed) return {};
  return {
    outsourceEnabled: true,
    outsourceCompanyId: draft.companyId,
    outsourceEmail: draft.email?.trim() || undefined,
    outsourceAmount: parseAmount(draft.amount) ?? undefined,
    numberOfOutsourceCleaners: draft.cleaners,
    numberOfOutsourceSupervisors: draft.supervisors,
  };
}

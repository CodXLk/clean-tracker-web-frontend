"use client";

import { useMemo, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { DateInput } from "@/components/shared/DateInput";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { SiteFilterSelect } from "@/components/admin/SiteFilterSelect";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import {
  EXPENSE_CATEGORIES,
  useDeleteOtherExpense,
  useOtherExpenses,
  useSaveOtherExpense,
  useSiteContracts,
  type ExpenseCategory,
  type OtherExpense,
} from "@/features/reports/hooks/useReports";
import { DATE_PRESETS, aud, day, label } from "@/features/reports/lib/format";
import { cn } from "@/lib/utils/cn";

const input = "h-9 rounded-lg border border-grey-300 bg-white px-2.5 text-sm text-on-surface";
const OVERHEAD = "Company overhead (no site)";

/** Costs the system doesn't record itself (equipment hire, travel…), so profit reports are complete. */
export function ExpensesPanel() {
  const initial = DATE_PRESETS[0]!.range();
  const [from, setFrom] = useState(initial.from);
  const [to, setTo] = useState(initial.to);
  const rangeError = !from || !to ? "Choose a start date and an end date." : to < from ? "The end date can't be before the start date." : null;
  const expenses = useOtherExpenses(from, to, !rangeError);
  const remove = useDeleteOtherExpense();
  const [editing, setEditing] = useState<OtherExpense | null>(null);
  const [error, setError] = useState<string | null>(null);
  const total = (expenses.data ?? []).reduce((sum, e) => sum + e.amount, 0);

  async function onDelete(expense: OtherExpense) {
    if (!window.confirm(`Remove "${expense.description}" (${aud(expense.amount)})?`)) return;
    setError(null);
    try {
      await remove.mutateAsync(expense.id);
      if (editing?.id === expense.id) setEditing(null);
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <ExpenseForm key={editing?.id ?? "new"} expense={editing} onDone={() => setEditing(null)} />

      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-end gap-3">
          <label className="flex flex-col gap-1 text-xs font-medium text-grey-600">
            From
            <DateInput aria-label="From" value={from} onValueChange={setFrom} className={cn(input, "w-40")} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium text-grey-600">
            To
            <DateInput aria-label="To" value={to} onValueChange={setTo} className={cn(input, "w-40")} />
          </label>
          <p className="ml-auto text-sm text-grey-600">
            Total <strong className="text-ink">{aud(total)}</strong>
          </p>
        </div>
        {rangeError && <p role="alert" className="mt-2 text-sm text-error">{rangeError}</p>}
      </div>
      {error && <p role="alert" className="text-sm text-error">{error}</p>}

      {expenses.isLoading ? (
        <div className="flex justify-center rounded-2xl bg-white py-12 shadow-sm"><LoadingSpinner /></div>
      ) : expenses.isError ? (
        <p role="alert" className="rounded-2xl bg-white p-6 text-sm text-error shadow-sm">{getErrorMessage(expenses.error)}</p>
      ) : (expenses.data ?? []).length === 0 ? (
        <p className="rounded-2xl bg-white py-12 text-center text-sm text-grey-500 shadow-sm">No other expenses in this period.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-grey-200 bg-grey-50 text-xs uppercase text-grey-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Site</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Description</th>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3 text-right">Amount</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-grey-100">
              {(expenses.data ?? []).map((e) => (
                <tr key={e.id} className={cn("hover:bg-grey-50", editing?.id === e.id && "bg-primary/5")}>
                  <td className="whitespace-nowrap px-4 py-3">{day(e.expenseDate)}</td>
                  <td className="px-4 py-3">{e.siteName ?? <span className="text-grey-500">{OVERHEAD}</span>}</td>
                  <td className="px-4 py-3">{label(e.category)}</td>
                  <td className="px-4 py-3">{e.description}</td>
                  <td className="px-4 py-3 text-grey-600">{e.reference ?? ""}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right font-semibold">{aud(e.amount)}</td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button type="button" onClick={() => setEditing(e)} className="mr-2 text-grey-600 hover:text-primary" aria-label="Edit">
                      <Pencil size={15} />
                    </button>
                    <button type="button" onClick={() => void onDelete(e)} className="text-grey-600 hover:text-error" aria-label="Remove">
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function ExpenseForm({ expense, onDone }: { expense: OtherExpense | null; onDone: () => void }) {
  const save = useSaveOtherExpense();
  const contracts = useSiteContracts();
  const [expenseDate, setExpenseDate] = useState(expense?.expenseDate ?? "");
  const [amount, setAmount] = useState(expense ? String(expense.amount) : "");
  const [category, setCategory] = useState<ExpenseCategory>(expense?.category ?? "EQUIPMENT");
  const [description, setDescription] = useState(expense?.description ?? "");
  const [reference, setReference] = useState(expense?.reference ?? "");
  const [siteId, setSiteId] = useState(expense?.siteId ?? "");
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const siteOptions = useMemo(
    () => [
      { id: "", name: OVERHEAD },
      ...(contracts.data ?? [])
        .map((s) => ({ id: s.siteId, name: `${s.siteName}${s.clientName ? ` · ${s.clientName}` : ""}` }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    ],
    [contracts.data],
  );

  async function submit() {
    const value = Number(amount);
    if (!expenseDate) return setError("Choose the expense date.");
    if (!/^\d+(\.\d{1,2})?$/.test(amount.trim()) || !(value > 0)) return setError("Enter an amount above 0 with at most 2 decimal places.");
    if (!description.trim()) return setError("Describe the expense.");
    setError(null);
    try {
      await save.mutateAsync({
        id: expense?.id,
        input: {
          expenseDate,
          amount: value,
          category,
          description: description.trim(),
          reference: reference.trim() || undefined,
          siteId: siteId || null,
        },
      });
      setAmount("");
      setDescription("");
      setReference("");
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
      onDone();
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <p className="mb-1 text-sm font-semibold text-ink">{expense ? "Edit expense" : "Add an expense"}</p>
      <p className="mb-3 text-xs text-grey-500">
        For costs not recorded elsewhere (cleaner and supervisor pay and delivered items are counted automatically).
        Amounts exclude GST. Leave the site empty for a company-wide cost.
      </p>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <label className="flex flex-col gap-1 text-xs font-medium text-grey-600">
          Date
          <DateInput aria-label="Expense date" value={expenseDate} onValueChange={setExpenseDate} className={input} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-grey-600">
          Amount (AUD, ex GST)
          <input className={input} inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 250" />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-grey-600">
          Category
          <select className={input} value={category} onChange={(e) => setCategory(e.target.value as ExpenseCategory)}>
            {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{label(c)}</option>)}
          </select>
        </label>
        <div className="flex flex-col gap-1 text-xs font-medium text-grey-600 lg:col-span-2">
          Site
          <SiteFilterSelect variant="field" sites={siteOptions} value={siteId} onChange={setSiteId}
            loading={contracts.isLoading} ariaLabel="Site" placeholder={OVERHEAD} searchPlaceholder="Search sites…" />
        </div>
        <label className="flex flex-col gap-1 text-xs font-medium text-grey-600">
          Reference (optional)
          <input className={input} value={reference} maxLength={100} onChange={(e) => setReference(e.target.value)} placeholder="Receipt / invoice no." />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-grey-600 sm:col-span-2 lg:col-span-5">
          Description
          <input className={input} value={description} maxLength={500} onChange={(e) => setDescription(e.target.value)} placeholder="e.g. Carpet machine hire" />
        </label>
        <div className="flex items-end gap-2">
          <button type="button" disabled={save.isPending} onClick={() => void submit()}
            className="h-9 flex-1 rounded-lg bg-primary px-4 text-sm font-medium text-white hover:bg-primary-variant disabled:opacity-60">
            {save.isPending ? "Saving…" : expense ? "Save" : "Add expense"}
          </button>
          {expense && (
            <button type="button" onClick={onDone} className="h-9 rounded-lg border border-grey-300 px-3 text-sm text-grey-700 hover:bg-grey-50">
              Cancel
            </button>
          )}
        </div>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-error">{error}</p>}
      {saved && <p className="mt-2 text-sm text-status-active">Saved.</p>}
    </div>
  );
}

"use client";

import { useMemo, useState } from "react";
import { AlertTriangle, Info } from "lucide-react";
import { Modal } from "@/components/shared/Modal";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { useSaveWorkOrderBilling, useWorkOrderBilling } from "@/features/work-orders/hooks/useWorkOrderBilling";
import { amountText, breakdownProblem, formatAud, leftToAssign, parseAmount, totals } from "@/features/work-orders/lib/billing";
import type { SaveWorkOrderBillingInput, WorkOrderBilling } from "@/features/work-orders/schemas/workOrderBilling.schema";
import { cn } from "@/lib/utils/cn";

interface WorkOrderBillingModalProps {
  workOrderId: string;
  poId: string;
  /** Starts on the breakdown even when there's none yet. */
  startWithBreakdown?: boolean;
  onClose: () => void;
}

/** Sets what the client is charged: one amount for the job, or an amount for each task. Management only. */
export function WorkOrderBillingModal({ workOrderId, poId, startWithBreakdown = false, onClose }: WorkOrderBillingModalProps) {
  const billing = useWorkOrderBilling(workOrderId);
  // Kept here so its error survives the form restarting from newer amounts.
  const save = useSaveWorkOrderBilling(workOrderId);

  async function submit(input: SaveWorkOrderBillingInput) {
    try {
      await save.mutateAsync(input);
      onClose();
    } catch {
      // Shown by the form.
    }
  }

  return (
    <Modal
      open
      onClose={() => {
        if (!save.isPending) onClose();
      }}
      title="Client amount & breakdown"
      description={`Work order ${poId}`}
      maxWidthClassName="max-w-2xl"
    >
      {billing.isFetching && !billing.isFetchedAfterMount ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner />
        </div>
      ) : billing.data ? (
        // A new version means someone changed the amounts: start again from the latest ones.
        <BillingForm
          key={billing.data.version}
          billing={billing.data}
          startWithBreakdown={startWithBreakdown}
          saving={save.isPending}
          saveError={save.isError ? getErrorMessage(save.error) : null}
          onSave={submit}
          onClose={onClose}
        />
      ) : (
        <p role="alert" className="text-sm font-medium text-error">{getErrorMessage(billing.error)}</p>
      )}
    </Modal>
  );
}

interface BillingFormProps {
  billing: WorkOrderBilling;
  startWithBreakdown: boolean;
  saving: boolean;
  saveError: string | null;
  onSave: (input: SaveWorkOrderBillingInput) => void;
  onClose: () => void;
}

function BillingForm({ billing, startWithBreakdown, saving, saveError, onSave, onClose }: BillingFormProps) {
  const [mode, setMode] = useState<"SINGLE" | "BREAKDOWN">(
    billing.breakdown || (startWithBreakdown && billing.tasks.length > 0) ? "BREAKDOWN" : "SINGLE",
  );
  const [clientText, setClientText] = useState(amountText(billing.subtotal));
  const clientAmount = parseAmount(clientText);
  const [byTask, setByTask] = useState<Record<string, string>>(() =>
    Object.fromEntries(billing.tasks.map((t) => [t.taskId, amountText(t.amount)])),
  );
  const [error, setError] = useState<string | null>(null);

  const amounts = useMemo(
    () => billing.tasks.map((t) => parseAmount(byTask[t.taskId] ?? "")),
    [byTask, billing.tasks],
  );

  function submit() {
    if (clientAmount == null) return setError("Enter the client amount.");
    if (Number.isNaN(clientAmount)) return setError("Enter amounts in dollars and cents, e.g. 250.00.");
    if (mode === "BREAKDOWN") {
      if (amounts.every((a) => a == null)) return setError("Enter an amount for at least one task.");
      const problem = breakdownProblem(clientAmount, amounts);
      if (problem) return setError(problem);
    }
    setError(null);
    onSave(
      mode === "SINGLE"
        ? { mode, amount: clientAmount, version: billing.version }
        : {
            mode,
            amount: clientAmount,
            lines: billing.tasks.map((t, i) => ({ taskId: t.taskId, amount: amounts[i] ?? null })),
            version: billing.version,
          },
    );
  }

  const noTasks = billing.tasks.length === 0;
  return (
    <form
      noValidate
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <div role="radiogroup" aria-label="How the client is charged" className="grid gap-2 sm:grid-cols-2">
        <ModeOption active={mode === "SINGLE"} onClick={() => setMode("SINGLE")} title="One amount" text="One total for the whole job" />
        <ModeOption
          active={mode === "BREAKDOWN"}
          disabled={noTasks}
          onClick={() => setMode("BREAKDOWN")}
          title="Breakdown by task"
          text={noTasks ? "Add tasks to this work order first" : "An amount for each task"}
        />
      </div>

      {billing.priceType === "RATE_PER_HOUR" && billing.clientAmount != null && (
        <Notice>
          The client amount is currently {formatAud(billing.clientAmount)} per hour. Saving replaces it with the total below.
        </Notice>
      )}
      {billing.removed.length > 0 && <RemovedAmounts removed={billing.removed} />}

      <div className="flex flex-col gap-3">
        <label htmlFor="wo-client-amount" className="text-sm font-medium text-on-surface">
          Client amount, excluding GST
        </label>
        <AmountInput id="wo-client-amount" value={clientText} onChange={setClientText} className="max-w-xs" autoFocus />
        <p className="text-sm text-body-2">
          {mode === "BREAKDOWN"
            ? "The task amounts below must add up to this amount."
            : billing.description
              ? "Quotations and invoices describe it with this work order's \u201cWhat needs to be done\u201d."
              : "This work order has no \u201cWhat needs to be done\u201d, so quotations and invoices list its tasks instead."}
        </p>
      </div>
      {mode === "BREAKDOWN" && (
        <>
          <TaskAmounts
            tasks={billing.tasks}
            values={byTask}
            amounts={amounts}
            onChange={(taskId, value) => setByTask((all) => ({ ...all, [taskId]: value }))}
          />
          <BreakdownCheck clientAmount={clientAmount} amounts={amounts} onUseSum={setClientText} />
        </>
      )}

      <WorkOrderTotals {...totals([clientAmount])} />

      {(error || saveError) && (
        <p role="alert" className="rounded-lg bg-error/10 px-3 py-2 text-sm font-medium text-error">
          {error ?? saveError}
        </p>
      )}
      <div className="flex justify-end gap-3">
        <button type="button" onClick={onClose} disabled={saving}
          className="rounded-xl border border-grey-300 px-4 py-2.5 text-sm font-medium text-on-surface transition-colors hover:bg-grey-100 disabled:opacity-60">
          Cancel
        </button>
        <button type="submit" disabled={saving}
          className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60">
          {saving ? "Saving…" : "Save amount"}
        </button>
      </div>
    </form>
  );
}

/** Amounts whose task was removed: still part of the client amount until the breakdown is saved again. */
export function RemovedAmounts({ removed }: { removed: WorkOrderBilling["removed"] }) {
  return (
    <Notice>
      No longer in this work order, but still part of the client amount:{" "}
      {removed.map((r) => `${r.description} (${formatAud(r.amount)})`).join(", ")}. Give that amount to other tasks, or
      lower the client amount.
    </Notice>
  );
}

/** Compares the task amounts with the client amount they must add up to, both excluding GST. */
export function BreakdownCheck({ clientAmount, amounts, onUseSum }: {
  clientAmount: number | null;
  amounts: (number | null)[];
  onUseSum: (amount: string) => void;
}) {
  const { subtotal } = totals(amounts);
  const left = leftToAssign(clientAmount || 0, amounts);
  return (
    <div className={cn("rounded-xl px-3.5 py-3 text-sm", left === 0 ? "bg-success/10" : "bg-amber-50 text-amber-900")}>
      <dl className="tabular-nums">
        <div className="flex justify-between gap-4"><dt>Client amount, excluding GST</dt><dd>{formatAud(clientAmount || 0)}</dd></div>
        <div className="mt-1 flex justify-between gap-4"><dt>Sum of the tasks</dt><dd>{formatAud(subtotal)}</dd></div>
        <div className="mt-1 flex justify-between gap-4 font-semibold" aria-live="polite">
          <dt>{left === 0 ? "The amounts match" : left > 0 ? "Left to assign" : "Over the client amount"}</dt>
          {left !== 0 && <dd>{formatAud(Math.abs(left))}</dd>}
        </div>
      </dl>
      {left !== 0 && subtotal > 0 && (
        <button
          type="button"
          onClick={() => onUseSum(amountText(subtotal))}
          className="mt-2.5 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-on-surface transition-colors hover:bg-grey-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Change the client amount to {formatAud(subtotal)}
        </button>
      )}
    </div>
  );
}

/** An amount for each task. `amounts` are the parsed `values`, in the order of the tasks. */
export function TaskAmounts({ tasks, values, amounts, onChange }: {
  tasks: WorkOrderBilling["tasks"];
  values: Record<string, string>;
  amounts: (number | null)[];
  onChange: (taskId: string, value: string) => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-hidden rounded-xl border border-line">
        <div className="flex items-center justify-between bg-grey-100 px-4 py-2.5 text-xs font-semibold text-grey-700">
          <span>Task</span>
          <span>Amount, excluding GST</span>
        </div>
        <ul className="max-h-[42vh] divide-y divide-line overflow-y-auto">
          {tasks.map((t, i) => (
            <li key={t.taskId} className="flex items-center gap-3 px-4 py-3">
              <label htmlFor={`amount-${t.taskId}`} className="min-w-0 flex-1">
                <span className="block break-words text-sm font-medium text-on-surface">{t.name}</span>
                <span className="block text-xs text-grey-600">
                  {[t.location, t.days > 1 ? `${t.days} days, one amount for all` : ""].filter(Boolean).join(" · ")}
                </span>
              </label>
              <AmountInput
                id={`amount-${t.taskId}`}
                value={values[t.taskId] ?? ""}
                onChange={(value) => onChange(t.taskId, value)}
                placeholder="Included"
                invalid={Number.isNaN(amounts[i])}
                className="w-36 shrink-0"
              />
            </li>
          ))}
        </ul>
      </div>
      <p className="text-xs text-grey-600">Tasks left empty are shown to the client as &ldquo;Included&rdquo;.</p>
    </div>
  );
}

function ModeOption({ active, disabled, onClick, title, text }: {
  active: boolean; disabled?: boolean; onClick: () => void; title: string; text: string;
}) {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "rounded-xl border px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
        active ? "border-primary bg-primary/5" : "border-grey-300 hover:bg-grey-50",
        disabled && "cursor-not-allowed opacity-60 hover:bg-transparent",
      )}
    >
      <span className="block text-sm font-semibold text-on-surface">{title}</span>
      <span className="block text-xs text-grey-600">{text}</span>
    </button>
  );
}

function AmountInput({ id, value, onChange, placeholder = "0.00", invalid, className, autoFocus }: {
  id: string; value: string; onChange: (value: string) => void; placeholder?: string; invalid?: boolean; className?: string; autoFocus?: boolean;
}) {
  return (
    <div className={cn("relative", className)}>
      <span aria-hidden="true" className="absolute inset-y-0 left-3 flex items-center text-sm text-grey-600">$</span>
      <input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        autoFocus={autoFocus}
        value={value}
        placeholder={placeholder}
        aria-invalid={invalid || undefined}
        onChange={(e) => onChange(e.target.value)}
        onBlur={() => {
          const amount = parseAmount(value);
          if (amount != null && !Number.isNaN(amount)) onChange(amountText(amount));
        }}
        className={cn(
          "h-11 w-full rounded-xl border bg-white pl-7 pr-3.5 text-right text-sm tabular-nums text-on-surface outline-none transition-colors placeholder:text-grey-500 focus:border-primary focus:ring-2 focus:ring-primary/20",
          invalid ? "border-error" : "border-grey-300",
        )}
      />
    </div>
  );
}

export function WorkOrderTotals({ subtotal, gst, total }: { subtotal: number; gst: number; total: number }) {
  return (
    <dl className="ml-auto w-full max-w-xs text-sm tabular-nums">
      <div className="flex justify-between py-1 text-on-surface"><dt>Sum</dt><dd>{formatAud(subtotal)}</dd></div>
      <div className="flex justify-between py-1 text-grey-600"><dt>GST 10%</dt><dd>{formatAud(gst)}</dd></div>
      <div className="mt-1 flex justify-between rounded-lg bg-grey-100 px-3 py-2 font-semibold text-on-surface">
        <dt>Total</dt><dd aria-live="polite">{formatAud(total)}</dd>
      </div>
    </dl>
  );
}

export function Notice({ tone = "warning", children }: { tone?: "warning" | "info"; children: React.ReactNode }) {
  const Icon = tone === "warning" ? AlertTriangle : Info;
  return (
    <div className={cn("flex items-start gap-2.5 rounded-xl px-3.5 py-3 text-sm",
      tone === "warning" ? "bg-amber-50 text-amber-900" : "bg-sky-50 text-sky-900")}>
      <Icon size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

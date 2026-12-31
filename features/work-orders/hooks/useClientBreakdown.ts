"use client";

import { useState } from "react";
import { amountText, parseAmount } from "@/features/work-orders/lib/billing";
import type { WorkOrderBilling } from "@/features/work-orders/schemas/workOrderBilling.schema";

/** The client amount's breakdown by task while a work order is being edited; saved with the rest of the work order. */
export function useClientBreakdown(billing: WorkOrderBilling | undefined) {
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [cleared, setCleared] = useState(false);
  // What the edits started from, so a colleague's newer amounts are never overwritten unnoticed.
  const [baseVersion, setBaseVersion] = useState<string | null>(null);

  const tasks = billing?.tasks ?? [];
  const values = Object.fromEntries(
    tasks.map((t) => [t.taskId, edits[t.taskId] ?? (cleared ? "" : amountText(t.amount))]),
  );
  const amounts = tasks.map((t) => parseAmount(values[t.taskId] ?? ""));
  const changed = cleared || tasks.some((t, i) => !Object.is(amounts[i], t.amount ?? null));
  const priced = amounts.filter((a) => a != null).length;
  const saved = !!billing?.breakdown;

  function start() {
    setBaseVersion((version) => version ?? billing?.version ?? null);
  }

  return {
    tasks,
    values,
    amounts,
    priced,
    changed,
    /** True when the work order already has a breakdown. */
    saved,
    setAmount(taskId: string, value: string) {
      start();
      setEdits((all) => ({ ...all, [taskId]: value }));
    },
    clear() {
      start();
      setEdits({});
      setCleared(true);
    },
    /**
     * The fields to add to the work order's update; nothing when neither the breakdown nor the amount it adds up to was
     * changed. An hourly rate has no breakdown, so it removes a saved one.
     */
    payload(priceChanged: boolean, hourly: boolean) {
      if (hourly ? !saved : !changed && !(saved && priceChanged)) return {};
      return {
        clientAmountLines: tasks.map((t, i) => ({ taskId: t.taskId, amount: hourly ? null : (amounts[i] ?? null) })),
        clientAmountVersion: baseVersion ?? billing?.version,
      };
    },
  };
}

export type ClientBreakdown = ReturnType<typeof useClientBreakdown>;

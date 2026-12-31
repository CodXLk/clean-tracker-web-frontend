"use client";

import { useState } from "react";
import { Modal } from "@/components/shared/Modal";
import { TextField } from "@/components/shared/TextField";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { useSaveOutsourceAmount } from "@/features/work-orders/hooks/useWorkOrderBilling";
import { useWorkOrder } from "@/features/work-orders/hooks/useWorkOrders";
import { amountText, parseAmount } from "@/features/work-orders/lib/billing";

/** What the outsource company is paid for a work order. Management only. */
export function OutsourceAmountModal({ workOrderId, poId, onClose }: { workOrderId: string; poId: string; onClose: () => void }) {
  const save = useSaveOutsourceAmount(workOrderId);
  const saved = useWorkOrder(workOrderId).data?.outsourceAmount;
  const [typed, setText] = useState<string | null>(null);
  const text = typed ?? amountText(saved);
  const [checked, setChecked] = useState(false);
  const amount = parseAmount(text);
  const invalid = amount == null || Number.isNaN(amount) || amount <= 0;
  const close = () => {
    if (!save.isPending) onClose();
  };
  return (
    <Modal open onClose={close} title="Outsource amount" description={`Work order ${poId}`} maxWidthClassName="max-w-md">
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          setChecked(true);
          if (!invalid) save.mutate(amount, { onSuccess: onClose });
        }}
      >
        <TextField
          label="Amount you pay the company (AUD, excluding GST)"
          name="outsource-amount"
          inputMode="decimal"
          required
          autoFocus
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="e.g. 500.00"
          error={checked && invalid ? "Enter an amount above zero, e.g. 500.00." : undefined}
          hint="Printed on the outsource quotation with 10% GST added. The client never sees it."
        />
        {save.isError && <p role="alert" className="text-sm font-medium text-error">{getErrorMessage(save.error)}</p>}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={close} disabled={save.isPending}
            className="rounded-xl border border-grey-300 px-4 py-2.5 text-sm font-medium text-on-surface transition-colors hover:bg-grey-100 disabled:opacity-60">
            Cancel
          </button>
          <button type="submit" disabled={save.isPending}
            className="rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60">
            {save.isPending ? "Saving…" : "Save amount"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

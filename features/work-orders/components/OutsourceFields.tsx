"use client";

import { TextField } from "@/components/shared/TextField";
import { useCreateOutsourceCompany, useOutsourceCompanies } from "@/features/outsource/hooks/useOutsourceCompanies";
import { SearchableSelect } from "@/features/user-management/components/SearchableSelect";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import type { OutsourceDraft } from "@/features/work-orders/lib/outsource";
import { WORK_ORDER_STATUS_VALUES, type WorkOrder } from "@/features/work-orders/schemas/workOrder.schema";
import { Notice } from "./WorkOrderBillingModal";

interface OutsourceFieldsProps {
  value: OutsourceDraft;
  onChange: (value: OutsourceDraft) => void;
  workOrder?: WorkOrder | null;
}

/** Hands the work to an outsource company, or back to our own cleaners. */
export function OutsourceFields({ value, onChange, workOrder }: OutsourceFieldsProps) {
  const companies = useOutsourceCompanies(value.enabled);
  const create = useCreateOutsourceCompany();
  const set = (patch: Partial<OutsourceDraft>) => onChange({ ...value, ...patch });
  const current = workOrder?.outsourceCompanyId ?? "";
  const done = !!workOrder && WORK_ORDER_STATUS_VALUES.indexOf(workOrder.status) >= WORK_ORDER_STATUS_VALUES.indexOf("TASKS_COMPLETED");
  const selected = companies.data?.find((c) => c.id === value.companyId);
  const assigned = workOrder?.cleanerProfiles.filter((p) => p.cleanerName).length ?? 0;
  const options = (companies.data ?? []).map((c) => ({ value: c.id, label: c.name, sublabel: c.email ?? undefined }));
  // A company that was removed since still shows on the work orders it has.
  if (current && workOrder?.outsourceCompanyName && !options.some((o) => o.value === current)) {
    options.push({ value: current, label: workOrder.outsourceCompanyName, sublabel: undefined });
  }

  function select(companyId: string) {
    create.reset();
    set({ companyId, email: null });
  }

  /** Typed a name in the picker: reuse an exact match, otherwise add the company. */
  function addCompany(name: string) {
    const existing = companies.data?.find((c) => c.name.trim().toLowerCase() === name.toLowerCase());
    if (existing) return select(existing.id);
    create.mutate({ name }, { onSuccess: (company) => select(company.id) });
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-grey-200 p-3.5">
      <label className="flex items-center gap-2 text-sm font-medium text-on-surface">
        <input type="checkbox" checked={value.enabled} disabled={done} onChange={(e) => set({ enabled: e.target.checked })} />
        Outsource this work order
      </label>
      {done ? (
        <p className="text-xs text-grey-600">The tasks are completed, so who does the work can&apos;t be changed any more.</p>
      ) : (
        !value.enabled && (current
          ? <Notice tone="info">
              When you save, the work goes back to your own cleaners. {workOrder?.outsourceCompanyName} isn&apos;t told automatically, so let them know.
            </Notice>
          : <p className="text-xs text-grey-600">Give the work to another company instead of your own cleaners.</p>)
      )}
      {value.enabled && (
        <>
          <SearchableSelect
            label="Outsource company"
            required
            disabled={done}
            loading={companies.isLoading || create.isPending}
            options={options}
            value={value.companyId || null}
            onChange={select}
            placeholder="Select a company, or type a new name"
            searchPlaceholder="Search or type a new company name…"
            onCreate={addCompany}
            createLabel={(text) => `Add "${text}" as a new company`}
            error={companies.isError ? getErrorMessage(companies.error) : create.isError ? getErrorMessage(create.error) : undefined}
          />
          <TextField
            label="Company email address"
            name="wo-outsource-email"
            type="email"
            required
            value={value.email ?? selected?.email ?? ""}
            onChange={(e) => set({ email: e.target.value })}
            placeholder="jobs@company.com.au"
            hint="Work orders and outsource quotations are sent here. It is saved for this company."
          />
          <TextField
            label="Amount you pay the company (AUD, excluding GST)"
            name="wo-outsource-amount"
            inputMode="decimal"
            value={value.amount}
            onChange={(e) => set({ amount: e.target.value })}
            placeholder="e.g. 500.00"
            hint="Optional now; needed for the outsource quotation. The client never sees it, and the company never sees the client amount."
          />
          {value.companyId !== current && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <TextField label="Company cleaners" name="wo-outsource-cleaners" type="number" min={0} max={100}
                  value={value.cleaners} onChange={(e) => set({ cleaners: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} />
                <TextField label="Company supervisors" name="wo-outsource-supervisors" type="number" min={0} max={100}
                  value={value.supervisors} onChange={(e) => set({ supervisors: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} />
              </div>
              <Notice tone="info">
                When you save, the company is emailed the job details (site, address, dates and what needs to be done), without any
                amounts. There is no cleaners share to manage.
              </Notice>
              {!current && assigned > 0 && (
                <Notice>
                  {assigned === 1 ? "The cleaner assigned to this work order is" : `The ${assigned} cleaners assigned to this work order are`} taken off it when you save.
                </Notice>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

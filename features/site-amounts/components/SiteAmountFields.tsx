"use client";

import {
  DURATION_LABELS,
  DURATION_TYPES,
  WEEKDAYS,
  paidPerDay,
  shortDay,
  type AmountsForm,
  type DayValues,
  type DurationType,
  type PayForm,
} from "@/features/site-amounts/lib/amounts";
import { cn } from "@/lib/utils/cn";

const input = "h-9 w-full rounded-lg border border-grey-300 bg-white px-2.5 text-sm text-on-surface";
const label = "flex flex-col gap-1 text-xs text-grey-600";

const CLIENT_HINTS: Record<DurationType, string> = {
  HOURLY: "Charged for the agreed hours of the scheduled days, for every cleaner.",
  DAILY: "Charged for each scheduled working day.",
  WEEKLY: "Spread evenly over the days it covers.",
  MONTHLY: "Spread evenly over the days it covers.",
  YEARLY: "Spread evenly over the days it covers.",
};

/** Client, cleaning and supervisor amounts. Management only: never render this for cleaners, supervisors or clients. */
export function SiteAmountFields({ value, onChange }: { value: AmountsForm; onChange: (v: AmountsForm) => void }) {
  return (
    <div className="grid grid-cols-1 gap-3 lg:grid-cols-3">
      <fieldset className="flex min-w-0 flex-col gap-3 rounded-xl border border-grey-200 bg-white p-3">
        <legend className="px-1 text-sm font-semibold text-on-surface">Client amount</legend>
        <p className="text-xs text-grey-500">What the client pays for this site, excluding GST.</p>
        <div className="grid grid-cols-2 items-end gap-2">
          <DurationSelect name="Client duration type" value={value.client.type}
            onChange={(type) => onChange({ ...value, client: { ...value.client, type } })} />
          <AmountInput name="Client amount" text="Amount ($)" value={value.client.amount}
            onChange={(amount) => onChange({ ...value, client: { ...value.client, amount } })} />
        </div>
        <p className="text-[11px] text-grey-500">{CLIENT_HINTS[value.client.type]}</p>
      </fieldset>
      <PayFields title="Cleaning amount" who="cleaner" value={value.cleaning} onChange={(cleaning) => onChange({ ...value, cleaning })} />
      <PayFields title="Supervisor amount" who="supervisor" value={value.supervision}
        onChange={(supervision) => onChange({ ...value, supervision })} />
    </div>
  );
}

function PayFields({ title, who, value, onChange }: {
  title: string;
  who: "cleaner" | "supervisor";
  value: PayForm;
  onChange: (v: PayForm) => void;
}) {
  const perDay = paidPerDay(value.type);
  const hourly = value.type === "HOURLY";
  const unit = hourly ? "per hour" : "per day";
  return (
    <fieldset className="flex min-w-0 flex-col gap-3 rounded-xl border border-grey-200 bg-white p-3">
      <legend className="px-1 text-sm font-semibold text-on-surface">{title}</legend>
      <p className="text-xs text-grey-500">What each {who} is allocated.</p>
      <div className="grid grid-cols-2 items-end gap-2">
        <DurationSelect name={`${title} duration type`} value={value.type} onChange={(type) => onChange({ ...value, type })} />
        <AmountInput name={title} text={`Amount per ${who} ($)`} value={value.amount} onChange={(amount) => onChange({ ...value, amount })} />
        <AmountInput name={`${title} weekend price`} text={`Weekend ${unit} (optional)`} value={value.weekendAmount} placeholder="Same as other days"
          onChange={(weekendAmount) => onChange({ ...value, weekendAmount })} />
        <label className={label}>
          Agreed hours a day{hourly && who === "cleaner" ? "" : " (optional)"}
          <input type="number" min={0} max={24} step="0.25" className={input} value={value.hours} aria-label={`${title} agreed hours`}
            onChange={(e) => onChange({ ...value, hours: e.target.value })} />
        </label>
      </div>
      {!perDay && (
        <p className="text-[11px] text-grey-500">
          {who === "cleaner"
            ? "Paid in full whatever days are missed; a cover gets the days they cover."
            : "Shared between the days they visit. Paid only when they visited in that period."}
          {value.weekendAmount.trim() !== "" && " With a weekend price it covers weekdays only, and weekend days worked are paid on top."}
        </p>
      )}
      {perDay && (
        <PerDay text={hourly ? "Different hourly amounts per day" : "Different amounts per day"} open={value.differsByDay} values={value.amountByDay} step="0.01" name={`${title} on`}
          onToggle={(differsByDay) => onChange({ ...value, differsByDay })} onChange={(amountByDay) => onChange({ ...value, amountByDay })} />
      )}
      <PerDay text="Different agreed hours per day" open={value.hoursDifferByDay} values={value.hoursByDay} step="0.25" name={`${title} hours on`}
        onToggle={(hoursDifferByDay) => onChange({ ...value, hoursDifferByDay })} onChange={(hoursByDay) => onChange({ ...value, hoursByDay })} />
      {perDay && (
        <label className={cn(label, "max-w-44")}>
          Public holiday multiplier
          <input type="number" min={0.1} max={10} step="0.05" className={input} value={value.holidayMultiplier}
            onChange={(e) => onChange({ ...value, holidayMultiplier: e.target.value })} />
        </label>
      )}
    </fieldset>
  );
}

function DurationSelect({ name, value, onChange }: { name: string; value: DurationType; onChange: (v: DurationType) => void }) {
  return (
    <label className={label}>
      Duration type
      <select className={input} value={value} onChange={(e) => onChange(e.target.value as DurationType)} aria-label={name}>
        {DURATION_TYPES.map((t) => (
          <option key={t} value={t}>{DURATION_LABELS[t]}</option>
        ))}
      </select>
    </label>
  );
}

function AmountInput({ name, text, value, onChange, placeholder }: {
  name: string;
  text: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  return (
    <label className={label}>
      {text}
      <input inputMode="decimal" className={input} value={value} placeholder={placeholder} aria-label={name}
        onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function PerDay({ text, name, open, values, step, onToggle, onChange }: {
  text: string;
  name: string;
  open: boolean;
  values: DayValues;
  step: string;
  onToggle: (open: boolean) => void;
  onChange: (v: DayValues) => void;
}) {
  return (
    <div>
      <label className="flex items-center gap-2 text-xs text-grey-700">
        <input type="checkbox" className="h-4 w-4 rounded border-grey-300" checked={open} onChange={(e) => onToggle(e.target.checked)} />
        {text}
      </label>
      {open && (
        <div className="mt-2 grid grid-cols-4 gap-2">
          {WEEKDAYS.map((d) => (
            <label key={d} className={label}>
              {shortDay(d)}
              <input type="number" min={0} step={step} className={cn(input, "px-1.5")} value={values[d] ?? ""} aria-label={`${name} ${d.toLowerCase()}`}
                onChange={(e) => onChange({ ...values, [d]: e.target.value })} />
            </label>
          ))}
          <p className="col-span-4 text-[11px] text-grey-500">Days left empty use the value above.</p>
        </div>
      )}
    </div>
  );
}

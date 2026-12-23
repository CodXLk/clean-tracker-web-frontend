import { z } from "zod";

export const WEEKDAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"] as const;
export type Weekday = (typeof WEEKDAYS)[number];

export const DURATION_TYPES = ["HOURLY", "DAILY", "WEEKLY", "MONTHLY", "YEARLY"] as const;
export type DurationType = (typeof DURATION_TYPES)[number];

export const DURATION_LABELS: Record<DurationType, string> = {
  HOURLY: "Hourly",
  DAILY: "Daily",
  WEEKLY: "Weekly",
  MONTHLY: "Monthly",
  YEARLY: "Yearly",
};
const PER: Record<DurationType, string> = { HOURLY: "hour", DAILY: "day", WEEKLY: "week", MONTHLY: "month", YEARLY: "year" };

const amount = z.union([z.number(), z.string()]).transform((v) => Number(v));
const optAmount = z.union([z.number(), z.string()]).nullable().optional().transform((v) => (v == null ? null : Number(v)));

const ClientAmountSchema = z.object({ effectiveFrom: z.string(), type: z.enum(DURATION_TYPES), amount });
const PayAmountSchema = z.object({
  effectiveFrom: z.string(),
  type: z.enum(DURATION_TYPES),
  amount,
  weekendAmount: optAmount,
  amountByDay: z.record(z.string(), amount).nullable().optional().transform((v) => v ?? {}),
  agreedMinutesPerDay: z.number().nullable().optional(),
  agreedMinutesByDay: z.record(z.string(), z.number()).nullable().optional().transform((v) => v ?? {}),
  publicHolidayMultiplier: optAmount,
  companyDefault: z.boolean().default(false),
});
export type PayAmount = z.infer<typeof PayAmountSchema>;

export const SiteAmountsSchema = z.object({
  siteId: z.string().uuid(),
  siteName: z.string(),
  generalSite: z.boolean(),
  client: ClientAmountSchema.nullable().optional(),
  cleaning: PayAmountSchema.nullable().optional(),
  supervision: PayAmountSchema.nullable().optional(),
  missing: z.array(z.string()).default([]),
  suggestedFrom: z.string(),
  history: z
    .array(
      z.object({
        effectiveFrom: z.string(),
        client: ClientAmountSchema.nullable().optional(),
        cleaning: PayAmountSchema.nullable().optional(),
        supervision: PayAmountSchema.nullable().optional(),
      }),
    )
    .default([]),
  /** After a save: how many invoices that aren't approved yet were recalculated. */
  updatedInvoices: z.number().nullable().optional(),
});
export type SiteAmounts = z.infer<typeof SiteAmountsSchema>;

export const MissingSiteSchema = z.object({
  siteId: z.string().uuid(),
  siteName: z.string(),
  missing: z.array(z.string()),
  suggestedFrom: z.string(),
});
export type MissingSite = z.infer<typeof MissingSiteSchema>;

interface PayRequest {
  type: DurationType;
  amount: number;
  weekendAmount: number | null;
  amountByDay: Partial<Record<Weekday, number>>;
  agreedMinutesPerDay: number | null;
  agreedMinutesByDay: Partial<Record<Weekday, number>>;
  publicHolidayMultiplier: number | null;
}

/** Body of PUT /site-amounts/{id}; parts left out stay as they are. */
export interface SiteAmountsRequest {
  effectiveFrom?: string;
  client?: { type: DurationType; amount: number };
  cleaning?: PayRequest;
  supervision?: PayRequest;
  /** Also override the amounts of these parts already set from later dates. */
  replaceLater?: boolean;
  /** Why, for the change log. Needed once an amount that was already set changes. */
  reason?: string;
}

export const AmountChangeSchema = z.object({
  id: z.string().uuid(),
  item: z.string(),
  effectiveFrom: z.string(),
  before: z.string().nullable().optional(),
  after: z.string().nullable().optional(),
  reason: z.string().nullable().optional(),
  changedBy: z.string().nullable().optional(),
  changedAt: z.string(),
});
export type AmountChange = z.infer<typeof AmountChangeSchema>;

// ── Form ──────────────────────────────────────────────────────────────────────

export type DayValues = Partial<Record<Weekday, string>>;

export interface PayForm {
  type: DurationType;
  amount: string;
  weekendAmount: string;
  differsByDay: boolean;
  amountByDay: DayValues;
  hours: string;
  hoursDifferByDay: boolean;
  hoursByDay: DayValues;
  holidayMultiplier: string;
}

export interface AmountsForm {
  client: { type: DurationType; amount: string };
  cleaning: PayForm;
  supervision: PayForm;
}

const EMPTY_PAY: PayForm = {
  type: "HOURLY",
  amount: "",
  weekendAmount: "",
  differsByDay: false,
  amountByDay: {},
  hours: "",
  hoursDifferByDay: false,
  hoursByDay: {},
  holidayMultiplier: "1",
};

function payForm(p: PayAmount | null | undefined): PayForm {
  if (!p) return EMPTY_PAY;
  const hoursByDay: DayValues = {};
  const amountByDay: DayValues = {};
  for (const d of WEEKDAYS) {
    if (p.agreedMinutesByDay[d] != null) hoursByDay[d] = String(p.agreedMinutesByDay[d]! / 60);
    if (p.amountByDay[d] != null) amountByDay[d] = String(p.amountByDay[d]);
  }
  return {
    type: p.type,
    amount: String(p.amount),
    weekendAmount: p.weekendAmount == null ? "" : String(p.weekendAmount),
    differsByDay: Object.keys(amountByDay).length > 0,
    amountByDay,
    hours: p.agreedMinutesPerDay == null ? "" : String(p.agreedMinutesPerDay / 60),
    hoursDifferByDay: Object.keys(hoursByDay).length > 0,
    hoursByDay,
    holidayMultiplier: String(p.publicHolidayMultiplier ?? 1),
  };
}

/** The form for a site's current amounts (empty for a new site). A company-default supervisor amount isn't the site's own. */
export function formOf(a: SiteAmounts | null | undefined): AmountsForm {
  return {
    client: { type: a?.client?.type ?? "MONTHLY", amount: a?.client ? String(a.client.amount) : "" },
    cleaning: payForm(a?.cleaning),
    supervision: a?.supervision?.companyDefault ? EMPTY_PAY : payForm(a?.supervision),
  };
}

export const paidPerDay = (type: DurationType) => type === "HOURLY" || type === "DAILY";

class FormError extends Error {}

function money(value: string, what: string): number {
  const v = value.trim();
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(v)) throw new FormError(`Enter ${what} as a number of 0 or more, with at most 2 decimals.`);
  return Number(v);
}

function minutes(value: string): number {
  const h = Number(value);
  if (value.trim() === "" || !Number.isFinite(h) || h < 0 || h > 24) throw new FormError("Agreed hours must be between 0 and 24 a day.");
  return Math.round(h * 60);
}

function payRequest(f: PayForm, who: "cleaning" | "supervisor"): PayRequest | null {
  if (f.amount.trim() === "") {
    if (f.weekendAmount.trim() !== "" || f.hours.trim() !== "") {
      throw new FormError(`Enter the ${who} amount (0 if nothing is paid).`);
    }
    return null;
  }
  const amountByDay: PayRequest["amountByDay"] = {};
  const agreedMinutesByDay: PayRequest["agreedMinutesByDay"] = {};
  for (const d of WEEKDAYS) {
    const a = f.amountByDay[d]?.trim();
    if (f.differsByDay && paidPerDay(f.type) && a) amountByDay[d] = money(a, `the ${who} amount for each day`);
    const h = f.hoursByDay[d]?.trim();
    if (f.hoursDifferByDay && h) agreedMinutesByDay[d] = minutes(h);
  }
  const holiday = f.holidayMultiplier.trim() === "" ? 1 : Number(f.holidayMultiplier);
  if (!Number.isFinite(holiday) || holiday <= 0 || holiday > 10) {
    throw new FormError("The public holiday multiplier must be more than 0 and at most 10.");
  }
  const request: PayRequest = {
    type: f.type,
    amount: money(f.amount, `the ${who} amount`),
    weekendAmount: f.weekendAmount.trim() === "" ? null : money(f.weekendAmount, `the ${who} weekend price`),
    amountByDay,
    agreedMinutesPerDay: f.hours.trim() === "" ? null : minutes(f.hours),
    agreedMinutesByDay,
    publicHolidayMultiplier: holiday,
  };
  if (who === "cleaning" && f.type === "HOURLY" && request.agreedMinutesPerDay == null && Object.keys(agreedMinutesByDay).length === 0) {
    throw new FormError("An hourly cleaning amount needs the agreed hours per cleaner per day.");
  }
  return request;
}

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/**
 * What to send for the form: only the parts that changed. When nothing changed but the date is earlier than the current
 * start, the current amounts are sent so they start earlier. `request` is undefined when there is nothing to save.
 */
export function requestOf(
  form: AmountsForm,
  current: SiteAmounts | null | undefined,
  effectiveFrom?: string,
): { request?: SiteAmountsRequest; error?: string } {
  const parts = (f: AmountsForm) => ({
    client: f.client.amount.trim() === "" ? null : { type: f.client.type, amount: money(f.client.amount, "the client amount") },
    cleaning: payRequest(f.cleaning, "cleaning"),
    supervision: payRequest(f.supervision, "supervisor"),
  });
  try {
    const was = parts(formOf(current));
    const now = parts(form);
    if ((was.client && !now.client) || (was.cleaning && !now.cleaning) || (was.supervision && !now.supervision)) {
      return { error: "An amount can't be left empty once it is set. Enter 0 if nothing is paid, or remove it in the history." };
    }
    const starts = {
      client: current?.client?.effectiveFrom,
      cleaning: current?.cleaning?.effectiveFrom,
      supervision: current?.supervision?.companyDefault ? undefined : current?.supervision?.effectiveFrom,
    };
    const changed = !same(now, was);
    const send = (part: keyof typeof starts) =>
      changed ? !same(now[part], was[part]) : !!effectiveFrom && !!starts[part] && starts[part]! > effectiveFrom;
    const request: SiteAmountsRequest = effectiveFrom ? { effectiveFrom } : {};
    if (now.client && send("client")) request.client = now.client;
    if (now.cleaning && send("cleaning")) request.cleaning = now.cleaning;
    if (now.supervision && send("supervision")) request.supervision = now.supervision;
    return request.client || request.cleaning || request.supervision ? { request } : {};
  } catch (e) {
    if (e instanceof FormError) return { error: e.message };
    throw e;
  }
}

const PART_LABELS = { client: "Client amount", cleaning: "Cleaning amount", supervision: "Supervisor amount" } as const;
const PARTS = Object.keys(PART_LABELS) as (keyof typeof PART_LABELS)[];

/** What a request changes on its effective date, e.g. "Cleaning amount: $100.00 per day → $110.00 per day". */
export function changesOf(request: SiteAmountsRequest | undefined, current: SiteAmounts | null | undefined, from: string): string[] {
  if (!request) return [];
  // The history is newest first, so the first entry on or before the date is the one it replaces.
  const history = current?.history ?? [];
  return PARTS.flatMap((part) => {
    const next = request[part];
    if (!next) return [];
    const now = history.find((h) => h.effectiveFrom <= from && h[part])?.[part];
    const after = amountText(next);
    if (!now) return [`${PART_LABELS[part]}: ${after}`];
    const before = amountText(now);
    return [`${PART_LABELS[part]}: ${before === after ? `${after} (its details change)` : `${before} → ${after}`}`];
  });
}

/** Whether the request changes an amount the site already has, so a reason is needed. */
export function changesSetAmount(request: SiteAmountsRequest | undefined, current: SiteAmounts | null | undefined): boolean {
  return !!request && (current?.history ?? []).some((h) => PARTS.some((part) => request[part] && h[part]));
}

/** Later dates, oldest first, that already have an amount for one of the parts being changed. */
export function laterDatesOf(request: SiteAmountsRequest | undefined, current: SiteAmounts | null | undefined, from: string): string[] {
  if (!request || !from) return [];
  return (current?.history ?? [])
    .filter((h) => h.effectiveFrom > from && PARTS.some((part) => request[part] && h[part]))
    .map((h) => h.effectiveFrom)
    .sort();
}

// ── Text ──────────────────────────────────────────────────────────────────────

const aud = (v: number) => v.toLocaleString("en-AU", { style: "currency", currency: "AUD" });
export const shortDay = (d: string) => d.slice(0, 1) + d.slice(1, 3).toLowerCase();

export function amountText(a: { type: DurationType; amount: number }): string {
  return `${aud(a.amount)} per ${PER[a.type]}`;
}

/** Second line of a pay amount: weekday amounts, weekend price and agreed hours. */
export function payDetails(p: PayAmount): string {
  const parts: string[] = [];
  const days = WEEKDAYS.filter((d) => p.amountByDay[d] != null);
  if (days.length > 0) parts.push(days.map((d) => `${shortDay(d)} ${aud(p.amountByDay[d]!)}`).join(", "));
  if (p.weekendAmount != null) parts.push(`weekend ${aud(p.weekendAmount)} per ${p.type === "HOURLY" ? "hour" : "day"}`);
  if (p.agreedMinutesPerDay != null) parts.push(`${p.agreedMinutesPerDay / 60} h agreed a day`);
  const hours = WEEKDAYS.filter((d) => p.agreedMinutesByDay[d] != null);
  if (hours.length > 0) parts.push(hours.map((d) => `${shortDay(d)} ${p.agreedMinutesByDay[d]! / 60} h`).join(", "));
  if (p.publicHolidayMultiplier != null && p.publicHolidayMultiplier !== 1) parts.push(`public holidays ×${p.publicHolidayMultiplier}`);
  return parts.join(" · ");
}

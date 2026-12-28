"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { clientApi } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";

const DAYS = ["MONDAY", "TUESDAY", "WEDNESDAY", "THURSDAY", "FRIDAY", "SATURDAY", "SUNDAY"] as const;
export type Weekday = (typeof DAYS)[number];
export const WEEKDAYS = DAYS;

const money = z.union([z.number(), z.string()]).nullable().optional().transform((v) => (v == null ? null : Number(v)));
const optStr = z.string().nullable().optional();
const optNum = z.number().nullable().optional();

export const RateSchema = z.object({
  id: z.string().uuid(),
  siteId: z.string().uuid().nullable().optional(),
  effectiveFrom: z.string(),
  cleaningRateType: z.enum(["HOURLY", "PER_VISIT"]),
  cleaningHourlyRate: money,
  cleaningPerVisitAmount: money,
  agreedMinutesPerDay: optNum,
  agreedMinutesByDay: z.record(z.string(), z.number()).default({}),
  supervisionHourlyRate: money,
  supervisionAgreedMinutesPerDay: optNum,
  supervisionRateType: z.enum(["HOURLY", "PER_VISIT"]).nullable().optional().transform((v) => v ?? "HOURLY"),
  supervisionPerVisitAmount: money,
  supervisionAgreedMinutesByDay: z.record(z.string(), z.number()).nullable().optional().transform((v) => v ?? {}),
  weekendMultiplier: money,
  publicHolidayMultiplier: money,
  supervisionWeekendMultiplier: money,
  supervisionPublicHolidayMultiplier: money,
});
export type Rate = z.infer<typeof RateSchema>;

export type RateType = "HOURLY" | "PER_VISIT";

export interface RateInput {
  effectiveFrom: string;
  cleaningRateType: RateType;
  cleaningHourlyRate?: number | null;
  cleaningPerVisitAmount?: number | null;
  agreedMinutesPerDay?: number | null;
  agreedMinutesByDay?: Partial<Record<Weekday, number>>;
  supervisionRateType?: RateType;
  supervisionHourlyRate?: number | null;
  supervisionPerVisitAmount?: number | null;
  supervisionAgreedMinutesPerDay?: number | null;
  supervisionAgreedMinutesByDay?: Partial<Record<Weekday, number>>;
  weekendMultiplier?: number | null;
  publicHolidayMultiplier?: number | null;
  supervisionWeekendMultiplier?: number | null;
  supervisionPublicHolidayMultiplier?: number | null;
  reason?: string;
}

/** A person's own agreement at a site (cleaner or supervisor): hours and/or their own rate for a date range. */
export const AgreedHoursSchema = z.object({
  id: z.string().uuid(),
  cleanerId: z.string().uuid().nullable().optional(),
  supervisorUserId: z.string().uuid().nullable().optional(),
  personRole: z.enum(["CLEANER", "SUPERVISOR"]).nullable().optional().transform((v) => v ?? "CLEANER"),
  cleanerName: optStr,
  effectiveFrom: z.string(),
  effectiveTo: optStr,
  agreedMinutesPerDay: optNum,
  agreedMinutesByDay: z.record(z.string(), z.number()).nullable().optional().transform((v) => v ?? {}),
  rateType: z.enum(["HOURLY", "PER_VISIT"]).nullable().optional(),
  hourlyRate: money,
  perVisitAmount: money,
});
export type AgreedHours = z.infer<typeof AgreedHoursSchema>;

export interface AgreedHoursInput {
  siteId: string;
  cleanerId?: string | null;
  supervisorUserId?: string | null;
  effectiveFrom: string;
  effectiveTo?: string | null;
  agreedMinutesPerDay?: number | null;
  agreedMinutesByDay?: Partial<Record<Weekday, number>>;
  rateType?: RateType | null;
  hourlyRate?: number | null;
  perVisitAmount?: number | null;
  reason?: string;
}

export const PersonSchema = z.object({
  userId: z.string().uuid(),
  name: z.string(),
  email: optStr,
  roles: z.array(z.string()).default([]),
  /** False: they have left, but may still have an invoice to finish. */
  active: z.boolean().default(true),
});
export type InvoicePerson = z.infer<typeof PersonSchema>;

export const SECTIONS = [
  "REGULAR_SITE",
  "COVER",
  "WORK_ORDER",
  "SUPERVISION",
  "SUPERVISION_COVER",
  "SUPERVISION_WO",
  "HAND_CARRY",
  "ADJUSTMENT",
] as const;
export type InvoiceSection = (typeof SECTIONS)[number];
export type PartRole = "CLEANER" | "SUPERVISOR";

export const InvoiceLineSchema = z.object({
  id: z.string().uuid(),
  role: z.enum(["CLEANER", "SUPERVISOR"]),
  section: z.enum(SECTIONS),
  lineDate: optStr,
  siteId: z.string().uuid().nullable().optional(),
  siteName: optStr,
  workOrderId: z.string().uuid().nullable().optional(),
  poId: optStr,
  description: optStr,
  actualMinutes: optNum,
  agreedMinutes: optNum,
  defaultMinutes: optNum,
  claimedMinutes: optNum,
  approvedMinutes: optNum,
  finalMinutes: z.number(),
  rateType: z.enum(["HOURLY", "PER_VISIT", "TOTAL"]).nullable().optional(),
  systemRate: money,
  approvedRate: money,
  finalRate: money,
  multiplier: money,
  defaultAmount: money,
  claimedAmount: money,
  approvedAmount: money,
  amount: money,
  locked: z.boolean(),
  lockReason: optStr,
  needsReview: z.boolean(),
  problem: optStr,
  note: optStr,
  adminNote: optStr,
  editable: z.boolean(),
  missingHours: z.boolean().default(false),
  personMinutes: optNum,
  personAmount: money,
  purchaseOrderId: z.string().uuid().nullable().optional(),
  deliveryId: z.string().uuid().nullable().optional(),
  items: z.array(z.string()).default([]),
  /** How a general day is paid; null for work orders and purchases. */
  payType: z.enum(["HOURLY", "DAILY", "WEEKLY", "MONTHLY", "YEARLY"]).nullable().optional(),
  /** A day the person added without a check-in; management accepts or declines it. */
  manual: z.boolean().default(false),
  decision: z.enum(["ACCEPTED", "DECLINED"]).nullable().optional(),
  /** The person changed the hours (or fixed amount) the system filled in. */
  hoursChanged: z.boolean().default(false),
  /** A day support cleaners worked: who asked and why, whether this person was the help, and if it still needs approval. */
  supportNote: optStr,
  supportHelper: z.boolean().default(false),
  supportPending: z.boolean().default(false),
});
export type InvoiceLine = z.infer<typeof InvoiceLineSchema>;

export const STATUSES = ["DRAFT", "PENDING", "REJECTED", "APPROVED", "PAID"] as const;
export type InvoiceStatus = (typeof STATUSES)[number];

const PartSchema = z.object({
  role: z.enum(["CLEANER", "SUPERVISOR"]),
  label: z.string(),
  completed: z.boolean(),
  completedAt: optStr,
  lineCount: z.number(),
  total: money,
  problems: z.number(),
  awaitingReview: z.number(),
});
export type InvoicePart = z.infer<typeof PartSchema>;

const PermissionsSchema = z.object({
  ownerEdit: z.boolean(),
  completeParts: z.boolean(),
  submit: z.boolean(),
  changePeriod: z.boolean(),
  delete: z.boolean(),
  refresh: z.boolean(),
  managerEdit: z.boolean(),
  approve: z.boolean(),
  reject: z.boolean(),
  reopen: z.boolean(),
  markPaid: z.boolean(),
  viewHistory: z.boolean(),
  /** Management preparing the invoice for the person. */
  onBehalf: z.boolean().default(false),
  /** A paid invoice management may correct on the person's next one. */
  correct: z.boolean().default(false),
});
export type InvoicePermissions = z.infer<typeof PermissionsSchema>;

const CorrectionSchema = z.object({
  id: z.string().uuid(),
  role: z.enum(["CLEANER", "SUPERVISOR"]),
  about: optStr,
  amount: money,
  reason: z.string(),
  createdBy: optStr,
  createdAt: z.string(),
  /** The approved invoice that paid it; empty until then. */
  invoiceNumber: optStr,
});

export const InvoiceSchema = z.object({
  id: z.string().uuid(),
  number: z.string(),
  personUserId: z.string().uuid(),
  personName: optStr,
  personEmail: optStr,
  periodFrom: z.string(),
  periodTo: z.string(),
  status: z.enum(STATUSES),
  totalAmount: money,
  notes: optStr,
  version: z.number().default(0),
  rejectionReason: optStr,
  awaitingReviewLines: z.number().default(0),
  problemLines: z.number().default(0),
  parts: z.array(PartSchema).default([]),
  lines: z.array(InvoiceLineSchema).default([]),
  can: PermissionsSchema,
  createdAt: optStr,
  updatedAt: optStr,
  submittedAt: optStr,
  approvedAt: optStr,
  rejectedAt: optStr,
  paidAt: optStr,
  pendingPurchases: z.array(z.string()).default([]),
  corrections: z.array(CorrectionSchema).default([]),
});
export type Invoice = z.infer<typeof InvoiceSchema>;

const SnapshotLineSchema = z.object({
  key: z.string(),
  role: z.string(),
  section: z.string(),
  date: optStr,
  siteName: optStr,
  poId: optStr,
  description: optStr,
  actualMinutes: optNum,
  agreedMinutes: optNum,
  defaultMinutes: optNum,
  claimedMinutes: optNum,
  approvedMinutes: optNum,
  finalMinutes: z.number(),
  rateType: optStr,
  rate: money,
  multiplier: money,
  claimedAmount: money,
  approvedAmount: money,
  amount: money,
  locked: z.boolean(),
  lockReason: optStr,
  needsReview: z.boolean(),
  problem: optStr,
  note: optStr,
  adminNote: optStr,
  items: optStr,
});
export type SnapshotLine = z.infer<typeof SnapshotLineSchema>;

const SnapshotSchema = z.object({
  number: z.string(),
  status: z.string(),
  version: z.number(),
  periodFrom: z.string(),
  periodTo: z.string(),
  totalAmount: money,
  notes: optStr,
  rejectionReason: optStr,
  parts: z.array(z.object({ role: z.string(), completed: z.boolean(), completedAt: optStr, total: money })).default([]),
  lines: z.array(SnapshotLineSchema).default([]),
});
export type InvoiceSnapshot = z.infer<typeof SnapshotSchema>;

export const InvoiceEventSchema = z.object({
  id: z.string().uuid(),
  action: z.string(),
  fromStatus: optStr,
  toStatus: optStr,
  version: optNum,
  actorUserId: z.string().uuid().nullable().optional(),
  actorFirstName: optStr,
  actorLastName: optStr,
  actorRole: optStr,
  comment: optStr,
  details: z.array(z.string()).default([]),
  totalAmount: money,
  createdAt: z.string(),
  snapshot: SnapshotSchema.nullable().optional().catch(null),
});
export type InvoiceEvent = z.infer<typeof InvoiceEventSchema>;

const AccessSchema = z.object({ eligible: z.boolean(), roles: z.array(z.string()).default([]) });

const keys = {
  all: ["invoices"] as const,
  list: (status: string | null) => [...keys.all, "list", status ?? "all"] as const,
  mine: () => [...keys.all, "mine"] as const,
  access: () => [...keys.all, "access"] as const,
  one: (id: string) => [...keys.all, "one", id] as const,
  history: (id: string) => [...keys.all, "history", id] as const,
  people: () => [...keys.all, "people"] as const,
  rates: (siteId: string | null) => [...keys.all, "rates", siteId ?? "default"] as const,
  agreed: (siteId: string) => [...keys.all, "agreed", siteId] as const,
};

export function useInvoices(status: InvoiceStatus | null = null) {
  return useQuery({
    queryKey: keys.list(status),
    queryFn: async () =>
      z.array(InvoiceSchema).parse(
        (await clientApi.get(status ? `${ENDPOINTS.invoices.list}?status=${status}` : ENDPOINTS.invoices.list)).data,
      ),
  });
}

export function useMyInvoices(enabled = true) {
  return useQuery({
    queryKey: keys.mine(),
    enabled,
    queryFn: async () => z.array(InvoiceSchema).parse((await clientApi.get(ENDPOINTS.invoices.mine)).data),
  });
}

/** Whether the signed-in user has invoices (in-house cleaner/supervisor). */
export function useInvoiceAccess(enabled = true) {
  return useQuery({
    queryKey: keys.access(),
    enabled,
    staleTime: 5 * 60_000,
    queryFn: async () => AccessSchema.parse((await clientApi.get(ENDPOINTS.invoices.access)).data),
  });
}

export function useInvoice(id: string | null) {
  return useQuery({
    queryKey: keys.one(id ?? ""),
    enabled: !!id,
    queryFn: async () => InvoiceSchema.parse((await clientApi.get(ENDPOINTS.invoices.byId(id!))).data),
  });
}

export function useInvoiceHistory(id: string | null, enabled = true) {
  return useQuery({
    queryKey: keys.history(id ?? ""),
    enabled: !!id && enabled,
    queryFn: async () => z.array(InvoiceEventSchema).parse((await clientApi.get(ENDPOINTS.invoices.history(id!))).data),
  });
}

export function useInvoicePeople(enabled = true) {
  return useQuery({
    queryKey: keys.people(),
    enabled,
    queryFn: async () => z.array(PersonSchema).parse((await clientApi.get(ENDPOINTS.invoices.people)).data),
  });
}

export function useRates(siteId: string | null, enabled = true) {
  return useQuery({
    queryKey: keys.rates(siteId),
    enabled,
    queryFn: async () =>
      z.array(RateSchema).parse(
        (await clientApi.get(siteId ? ENDPOINTS.invoices.siteRates(siteId) : ENDPOINTS.invoices.defaultRates)).data,
      ),
  });
}

export function useAgreedHours(siteId: string | null) {
  return useQuery({
    queryKey: keys.agreed(siteId ?? ""),
    enabled: !!siteId,
    queryFn: async () => z.array(AgreedHoursSchema).parse((await clientApi.get(ENDPOINTS.invoices.agreedHours(siteId!))).data),
  });
}

function useInvalidate() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: keys.all });
}

/** Rates and agreements are part of the site amounts and their change log too. */
function useInvalidateRates() {
  const qc = useQueryClient();
  const invalidate = useInvalidate();
  return () => {
    void qc.invalidateQueries({ queryKey: ["site-amounts"] });
    return invalidate();
  };
}

export function useAddRate() {
  const invalidate = useInvalidateRates();
  return useMutation({
    mutationFn: async ({ siteId, input }: { siteId: string | null; input: RateInput }) => {
      await clientApi.post(siteId ? ENDPOINTS.invoices.siteRates(siteId) : ENDPOINTS.invoices.defaultRates, input);
    },
    onSuccess: invalidate,
  });
}

export function useDeleteRate() {
  const invalidate = useInvalidateRates();
  return useMutation({
    mutationFn: async (rateId: string) => {
      await clientApi.delete(ENDPOINTS.invoices.rate(rateId));
    },
    onSuccess: invalidate,
  });
}

export function useAddAgreedHours() {
  const invalidate = useInvalidateRates();
  return useMutation({
    mutationFn: async (input: AgreedHoursInput) => {
      const { siteId, ...body } = input;
      await clientApi.post(ENDPOINTS.invoices.agreedHours(siteId), body);
    },
    onSuccess: invalidate,
  });
}

export function useDeleteAgreedHours() {
  const invalidate = useInvalidateRates();
  return useMutation({
    mutationFn: async (id: string) => {
      await clientApi.delete(ENDPOINTS.invoices.agreedHoursItem(id));
    },
    onSuccess: invalidate,
  });
}

/** Creates a draft (for yourself when personUserId is omitted). Overlapping one of the person's drafts merges into it. */
export function useCreateInvoice() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async (input: { personUserId?: string; from: string; to: string; notes?: string }) =>
      InvoiceSchema.parse((await clientApi.post(ENDPOINTS.invoices.list, input)).data),
    onSuccess: invalidate,
  });
}

export type InvoiceAction = "refresh" | "submit" | "approve" | "reject" | "reopen" | "paid" | "delete";

export function useInvoiceAction() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, action, comment, expectedTotal }: { id: string; action: InvoiceAction; comment?: string; expectedTotal?: number | null }) => {
      if (action === "delete") {
        await clientApi.delete(ENDPOINTS.invoices.byId(id));
        return;
      }
      const body = action === "approve" ? { comment, expectedTotal } : action === "reject" || action === "reopen" ? { reason: comment } : {};
      await clientApi.post(ENDPOINTS.invoices.action(id, action), body);
    },
    // Also after an error: an approval is refused when the invoice moved, and the new numbers must be shown.
    onSettled: invalidate,
  });
}

export function useInvoicePart() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, role, action }: { id: string; role: PartRole; action: "complete" | "reopen" }) => {
      await clientApi.post(ENDPOINTS.invoices.part(id, role, action));
    },
    onSuccess: invalidate,
  });
}

export function useChangeInvoicePeriod() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, from, to }: { id: string; from: string; to: string }) => {
      await clientApi.put(ENDPOINTS.invoices.period(id), { from, to });
    },
    onSuccess: invalidate,
  });
}

export interface LineEditInput {
  id: string;
  lineId: string;
  finalMinutes?: number | null;
  finalAmount?: number | null;
  rate?: number | null;
  note?: string | null;
  reset?: boolean;
}

export function useEditInvoiceLine() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, lineId, ...body }: LineEditInput) => {
      await clientApi.put(ENDPOINTS.invoices.line(id, lineId), body);
    },
    onSuccess: invalidate,
  });
}

const DayOptionSchema = z.object({
  role: z.enum(["CLEANER", "SUPERVISOR"]),
  siteId: z.string().uuid().nullable().optional(),
  siteName: optStr,
  workOrderId: z.string().uuid().nullable().optional(),
  title: z.string(),
  from: optStr,
  to: optStr,
});
export type DayOption = z.infer<typeof DayOptionSchema>;

/** Sites and work orders the person can add a day for. */
export function useDayOptions(id: string, enabled: boolean) {
  return useQuery({
    queryKey: [...keys.one(id), "day-options"],
    enabled,
    queryFn: async () => z.array(DayOptionSchema).parse((await clientApi.get(ENDPOINTS.invoices.dayOptions(id))).data),
  });
}

export interface AddDayInput {
  role: PartRole;
  siteId?: string | null;
  workOrderId?: string | null;
  date: string;
  minutes: number;
  note?: string;
}

export function useAddInvoiceDay() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: AddDayInput }) => {
      await clientApi.post(ENDPOINTS.invoices.days(id), input);
    },
    onSuccess: invalidate,
  });
}

export function useRemoveInvoiceDay() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, lineId }: { id: string; lineId: string }) => {
      await clientApi.delete(ENDPOINTS.invoices.line(id, lineId));
    },
    onSuccess: invalidate,
  });
}

/** Management accepts or declines a day added without a check-in. */
export function useDecideInvoiceDay() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, lineId, accept }: { id: string; lineId: string; accept: boolean }) => {
      await clientApi.post(ENDPOINTS.invoices.decision(id, lineId), { accept });
    },
    onSuccess: invalidate,
  });
}

/** `lineId` is the line it is about, or null with the `role` of the part. Negative amounts are taken off. */
export interface CorrectionInput {
  lineId: string | null;
  role: PartRole | null;
  amount: number;
  reason: string;
}

export function useAddCorrection() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: CorrectionInput }) => {
      await clientApi.post(ENDPOINTS.invoices.corrections(id), input);
    },
    onSuccess: invalidate,
  });
}

export function useRemoveCorrection() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, correctionId }: { id: string; correctionId: string }) => {
      await clientApi.delete(ENDPOINTS.invoices.correction(id, correctionId));
    },
    onSuccess: invalidate,
  });
}

/** Several line edits in one request (e.g. management changing a site's rate on every day). */
export function useEditInvoiceLines() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, edits }: { id: string; edits: Omit<LineEditInput, "id">[] }) => {
      await clientApi.put(ENDPOINTS.invoices.lines(id), { edits });
    },
    onSuccess: invalidate,
  });
}

export function useSaveInvoiceNotes() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: async ({ id, notes }: { id: string; notes: string }) => {
      await clientApi.put(ENDPOINTS.invoices.notes(id), { notes });
    },
    onSuccess: invalidate,
  });
}

/** What a manager should look at before approving: hours the person changed, and days without a check-in inside flat pay. */
export function approvalWarnings(inv: Invoice): string[] {
  if (!inv.can.managerEdit) return [];
  const out: string[] = [];
  const changed = inv.lines.filter((l) => l.hoursChanged).length;
  if (changed > 0) out.push(`${changed} line(s) have hours or amounts that differ from what the system filled in. They are highlighted.`);
  const absent = inv.lines.filter((l) => l.payType && !["HOURLY", "DAILY"].includes(l.payType) && !l.manual && !l.actualMinutes).length;
  if (absent > 0) out.push(`${absent} planned day(s) with no check-in are paid because the pay is a flat weekly, monthly or yearly amount.`);
  return out;
}

export function formatMoney(v: number | null | undefined): string {
  if (v == null || Number.isNaN(v)) return "—";
  return v.toLocaleString("en-AU", { style: "currency", currency: "AUD" });
}

export function hoursText(m?: number | null): string {
  return m == null ? "—" : (m / 60).toFixed(2);
}

export const SECTION_LABELS: Record<InvoiceSection, string> = {
  REGULAR_SITE: "General cleaning",
  COVER: "Cover cleaning",
  WORK_ORDER: "Work orders",
  SUPERVISION: "Supervision / inspections",
  SUPERVISION_COVER: "Supervision covers",
  SUPERVISION_WO: "Work order supervision",
  HAND_CARRY: "Hand-carry purchases",
  ADJUSTMENT: "Corrections to earlier invoices",
};

export const STATUS_LABELS: Record<InvoiceStatus, string> = {
  DRAFT: "Draft",
  PENDING: "Pending approval",
  REJECTED: "Returned for changes",
  APPROVED: "Approved",
  PAID: "Paid",
};

export const STATUS_TONE: Record<InvoiceStatus, string> = {
  DRAFT: "bg-grey-100 text-grey-700",
  PENDING: "bg-status-pending/10 text-status-pending",
  REJECTED: "bg-error/10 text-error",
  APPROVED: "bg-primary/10 text-ink",
  PAID: "bg-success/10 text-success",
};

export const ACTION_LABELS: Record<string, string> = {
  CREATED: "Draft created",
  PERIOD_CHANGED: "Dates changed",
  LINE_EDITED: "Line edited",
  NOTES_EDITED: "Notes edited",
  HOURS_UPDATED: "Hours records changed",
  PART_COMPLETED: "Part completed",
  PART_REOPENED: "Part reopened",
  BACK_TO_DRAFT: "Back to draft",
  SUBMITTED: "Submitted for approval",
  APPROVED: "Approved",
  REJECTED: "Returned for changes",
  REOPENED: "Approved invoice reopened",
  PAID: "Marked paid",
  CORRECTED: "Correction",
};

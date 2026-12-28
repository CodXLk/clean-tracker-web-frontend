import { z } from "zod";

const optStr = z.string().nullable().optional();
const uuid = z.string().uuid();

/** Longest support a cleaner can ask for, both days included. */
export const MAX_SUPPORT_DAYS = 14;

// Mirrors backend SupportRequestResponse.
const SupportHelperSchema = z.object({
  id: uuid,
  cleanerId: uuid,
  name: optStr,
  status: z.enum(["PENDING", "ACCEPTED", "DECLINED", "CANCELLED"]),
  note: optStr,
  respondedAt: optStr,
});
export type SupportHelper = z.infer<typeof SupportHelperSchema>;

export const SupportRequestSchema = z.object({
  id: uuid,
  siteId: uuid,
  siteName: optStr,
  workOrderId: uuid.nullable().optional(),
  poId: optStr,
  requesterUserId: uuid,
  requesterName: optStr,
  startDate: z.string(),
  endDate: z.string(),
  reason: z.string(),
  status: z.enum(["UPCOMING", "ACTIVE", "ENDED", "CANCELLED"]),
  createdAt: optStr,
  canCancel: z.boolean().default(false),
  cleaners: z.array(SupportHelperSchema).default([]),
});
export const SupportRequestListSchema = z.array(SupportRequestSchema);
export type SupportRequest = z.infer<typeof SupportRequestSchema>;

/** A colleague's request for my help. */
export const SupportInviteSchema = z.object({
  id: uuid,
  requestId: uuid,
  siteId: uuid,
  siteName: optStr,
  streetAddress: optStr,
  workOrderId: uuid.nullable().optional(),
  poId: optStr,
  requesterName: optStr,
  startDate: z.string(),
  endDate: z.string(),
  reason: z.string(),
  status: z.enum(["PENDING", "ACCEPTED"]),
  requestStatus: z.string(),
});
export const SupportInviteListSchema = z.array(SupportInviteSchema);
export type SupportInvite = z.infer<typeof SupportInviteSchema>;

/** A site (general cleaning) or work order I can ask support for. */
export const SupportOptionListSchema = z.array(
  /** `today` is the working day at the site: it can differ from the device's date, and an overnight shift keeps its start day. */
  z.object({ siteId: uuid, siteName: optStr, workOrderId: uuid.nullable().optional(), poId: optStr, today: z.string(), overnight: z.boolean().optional() }),
);
export type SupportOption = z.infer<typeof SupportOptionListSchema>[number];

export const SupportCandidateListSchema = z.array(
  z.object({ cleanerId: uuid, name: z.string(), eligible: z.boolean(), reason: optStr }),
);
export type SupportCandidate = z.infer<typeof SupportCandidateListSchema>[number];

const SupportDayRowSchema = z.object({
  id: uuid,
  name: optStr,
  helper: z.boolean(),
  workedMinutes: z.number(),
  minutes: z.number(),
  /** The pay is entered as an amount (fixed work order share, or a helper where pay isn't hourly). */
  needsAmount: z.boolean(),
  amount: z.number().nullable().optional(),
  approved: z.boolean(),
  invoiced: z.boolean(),
  own: z.boolean(),
  /** The hours the person asks for on their invoice, when they differ from what was recorded. */
  claimedMinutes: z.number().nullable().optional(),
});
export type SupportDayRow = z.infer<typeof SupportDayRowSchema>;

/** Everyone who worked on a day support cleaners came. No date: a fixed-price work order, approved as a whole. */
export const SupportDaySchema = z.object({
  siteId: uuid.nullable().optional(),
  siteName: optStr,
  workOrderId: uuid.nullable().optional(),
  poId: optStr,
  date: optStr,
  notes: z.array(z.string()).default([]),
  fixedPrice: z.boolean(),
  allocated: z.number().nullable().optional(),
  approved: z.boolean(),
  rows: z.array(SupportDayRowSchema).default([]),
});
export const SupportDayListSchema = z.array(SupportDaySchema);
export type SupportDay = z.infer<typeof SupportDaySchema>;

/** Which support day to open. */
export interface SupportDayKey {
  siteId?: string | null;
  workOrderId?: string | null;
  date?: string | null;
}

export interface CreateSupportInput {
  siteId: string;
  workOrderId?: string | null;
  startDate: string;
  endDate: string;
  reason: string;
  cleanerIds: string[];
}

export interface ApproveSupportDayInput extends SupportDayKey {
  rows: { id: string; minutes?: number; amount?: number }[];
  note?: string;
}

/** Notification refs: "siteId|date", or "wo|workOrderId|date". */
export function parseSupportDayRef(ref: string | null | undefined): SupportDayKey | null {
  const parts = (ref ?? "").split("|");
  if (parts[0] === "wo" && parts[1]) return { workOrderId: parts[1], date: parts[2] || null };
  return parts[0] && parts[1] ? { siteId: parts[0], date: parts[1] } : null;
}

/** "Riverside Office", or "PO 1024 · Riverside Office". */
export function supportPlace(s: { siteName?: string | null; poId?: string | null }): string {
  return [s.poId ? `PO ${s.poId}` : null, s.siteName].filter(Boolean).join(" · ") || "Site";
}

/** The date `days` after a yyyy-MM-dd date. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

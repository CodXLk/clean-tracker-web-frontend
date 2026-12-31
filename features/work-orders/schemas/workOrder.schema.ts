import { z } from "zod";
import { SiteLocationSchema } from "@/components/maps/siteLocation";

// Mirrors backend WorkOrderStatus.
export const WORK_ORDER_STATUS_VALUES = [
  "PENDING",
  "APPROVED",
  "ONGOING",
  "TASKS_COMPLETED",
  "PENDING_REVIEW",
  "COMPLETED",
] as const;
export const WorkOrderStatusSchema = z.enum(WORK_ORDER_STATUS_VALUES);
export type WorkOrderStatus = z.infer<typeof WorkOrderStatusSchema>;

export const WORK_ORDER_STATUS_LABELS: Record<WorkOrderStatus, string> = {
  PENDING: "Pending",
  APPROVED: "Approved",
  ONGOING: "Ongoing",
  TASKS_COMPLETED: "Tasks Completed",
  PENDING_REVIEW: "Client Review Pending",
  COMPLETED: "Completed",
};

// Once a supervisor marks tasks completed the work order leaves active operations: its tasks and
// its "manage profiles" row are hidden from the Operations tab until status moves back below this.
const WORK_ORDER_INACTIVE_STATUSES: ReadonlySet<WorkOrderStatus> = new Set([
  "TASKS_COMPLETED",
  "PENDING_REVIEW",
  "COMPLETED",
]);
export function isWorkOrderActiveInOperations(status: WorkOrderStatus): boolean {
  return !WORK_ORDER_INACTIVE_STATUSES.has(status);
}

// Mirrors backend WorkOrderPriceType.
export const WORK_ORDER_PRICE_TYPE_VALUES = ["TOTAL_AMOUNT", "RATE_PER_HOUR"] as const;
export const WorkOrderPriceTypeSchema = z.enum(WORK_ORDER_PRICE_TYPE_VALUES);
export type WorkOrderPriceType = z.infer<typeof WorkOrderPriceTypeSchema>;

export const WORK_ORDER_PRICE_TYPE_LABELS: Record<WorkOrderPriceType, string> = {
  TOTAL_AMOUNT: "Total amount",
  RATE_PER_HOUR: "Rate per hour",
};

// One work-order cleaner slot — mirrors backend WorkOrderCleanerProfileResponse.
export const WorkOrderCleanerProfileSchema = z.object({
  id: z.string().uuid(),
  profileIndex: z.number(),
  label: z.string(),
  cleanerId: z.string().uuid().nullable().optional(),
  cleanerName: z.string().nullable().optional(),
  taskCount: z.number().nullable().optional(),
  approvalStatus: z.enum(["PENDING", "APPROVED"]).nullable().optional(),
});
export type WorkOrderCleanerProfile = z.infer<typeof WorkOrderCleanerProfileSchema>;
export const WorkOrderCleanerProfileListSchema = z.array(WorkOrderCleanerProfileSchema);

// One work-order supervisor slot — mirrors backend WorkOrderSupervisorProfileResponse.
export const WorkOrderSupervisorProfileSchema = z.object({
  id: z.string().uuid(),
  profileIndex: z.number(),
  label: z.string(),
  supervisorId: z.string().uuid().nullable().optional(),
  supervisorName: z.string().nullable().optional(),
  taskCount: z.number().nullable().optional(),
  approvalStatus: z.enum(["PENDING", "APPROVED"]).nullable().optional(),
});
export type WorkOrderSupervisorProfile = z.infer<typeof WorkOrderSupervisorProfileSchema>;
export const WorkOrderSupervisorProfileListSchema = z.array(WorkOrderSupervisorProfileSchema);

// One client-sent photo — mirrors backend WorkOrderPhotoResponse.
export const WorkOrderPhotoSchema = z.object({
  id: z.string().uuid(),
  originalFilename: z.string().nullable().optional(),
  contentType: z.string().nullable().optional(),
  sizeBytes: z.number().nullable().optional(),
  createdAt: z.string().nullable().optional(),
});
export type WorkOrderPhoto = z.infer<typeof WorkOrderPhotoSchema>;

// Mirrors backend WorkOrderResponse.
export const WorkOrderSchema = z.object({
  id: z.string().uuid(),
  poId: z.string(),
  siteId: z.string().uuid().nullable().optional(),
  siteName: z.string().nullable().optional(),
  description: z.string().nullable().optional(),
  startDate: z.string().nullable().optional(),
  startTime: z.string().nullable().optional(),
  endTime: z.string().nullable().optional(),
  expectedDurationDays: z.number().nullable().optional(),
  taskDates: z.array(z.string()).default([]),
  numberOfCleaners: z.number().default(0),
  numberOfSupervisors: z.number().default(0),
  priceType: WorkOrderPriceTypeSchema.nullable().optional(),
  priceAmount: z.number().nullable().optional(),
  cleaningAllocatedAmount: z.number().nullable().optional(),
  cleaningAllocatedType: WorkOrderPriceTypeSchema.nullable().optional(),
  supervisionAllocatedAmount: z.number().nullable().optional(),
  supervisionAllocatedType: WorkOrderPriceTypeSchema.nullable().optional(),
  profitAmount: z.number().nullable().optional(),
  status: WorkOrderStatusSchema,
  requiredCertificatesAllWorkers: z.array(z.string()).default([]),
  requiredCertificatesAnyWorker: z.array(z.string()).default([]),
  cleanerProfiles: z.array(WorkOrderCleanerProfileSchema).default([]),
  supervisorProfiles: z.array(WorkOrderSupervisorProfileSchema).default([]),
  photos: z.array(WorkOrderPhotoSchema).default([]),
  taskCount: z.number().default(0),
  active: z.boolean().default(true),
  createdAt: z.string().nullable().optional(),
  /** Client's note about the start date (e.g. recurring visits). */
  startNote: z.string().nullable().optional(),
  /** Raised by the client through the portal. */
  requestedByClient: z.boolean().default(false),
  /** The client's reviews of the finished work, oldest first. */
  clientReviews: z
    .array(
      z.object({
        id: z.string().uuid(),
        decision: z.enum(["APPROVED", "CHANGES_REQUESTED"]),
        note: z.string().nullable().optional(),
        reviewerName: z.string().nullable().optional(),
        createdAt: z.string(),
        photos: z
          .array(z.object({ id: z.string().uuid(), originalFilename: z.string().nullable().optional() }))
          .default([]),
      }),
    )
    .default([]),
  /** The client asked for changes in the current review round (waiting for management). */
  changesRequested: z.boolean().default(false),
  /** Where the site is (missing from older servers). */
  location: SiteLocationSchema.nullish(),
  /** The company doing the work instead of our own cleaners. */
  outsourceCompanyId: z.string().uuid().nullish(),
  outsourceCompanyName: z.string().nullish(),
  /** What the outsource company is paid, excluding GST (management only). */
  outsourceAmount: z.number().nullish(),
  /** When the outsource company was last emailed the job details. */
  outsourceEmailedAt: z.string().nullish(),
});
export type WorkOrder = z.infer<typeof WorkOrderSchema>;
export type WorkOrderClientReview = WorkOrder["clientReviews"][number];
export const WorkOrderListSchema = z.array(WorkOrderSchema);

// Outbound create payload — matches CreateWorkOrderRequest. Work-order dates come from its tasks.
export interface OneTimeSiteInput {
  /** Existing client company — or omit and send {@link newClientCompanyName} to create one. */
  clientCompanyId?: string;
  /** Existing client contact — or omit and send {@link newClientName} + {@link newClientEmail}. */
  clientId?: string;
  /** New client company created with the work order. */
  newClientCompanyName?: string;
  /** New client contact (and portal login) created with the work order. */
  newClientName?: string;
  newClientEmail?: string;
  siteName: string;
  /** Category of the one-time site. Defaults to WORK_ORDER on the backend when omitted. */
  siteType?: string;
  contactPersonName?: string;
  contactNumber?: string;
  googleMapsLink?: string;
  streetAddress?: string;
  latitude?: number | null;
  longitude?: number | null;
  geofenceRadiusMeters?: number | null;
  nfcTagId?: string;
}

export interface CreateWorkOrderInput extends OutsourceInput {
  /** Optional — a PW-number is generated when blank. */
  poId?: string;
  /** Existing site to attach the work order to. Omit when creating a one-time site. */
  siteId?: string;
  /** When true, create a one-time (temporary) site named after the PO ID. */
  oneTimeSite?: boolean;
  oneTimeSiteDetails?: OneTimeSiteInput;
  description?: string;
  /** Optional first day the work order may schedule tasks (ISO date). */
  startDate?: string;
  startTime?: string;
  endTime?: string;
  numberOfCleaners?: number;
  numberOfSupervisors?: number;
  priceType?: WorkOrderPriceType;
  priceAmount?: number;
  cleaningAllocatedAmount?: number;
  cleaningAllocatedType?: WorkOrderPriceType;
  supervisionAllocatedAmount?: number;
  supervisionAllocatedType?: WorkOrderPriceType;
  requiredCertificatesAllWorkers?: string[];
  requiredCertificatesAnyWorker?: string[];
}

/** Who does the work; left out = unchanged. */
export interface OutsourceInput {
  outsourceEnabled?: boolean;
  numberOfOutsourceCleaners?: number;
  numberOfOutsourceSupervisors?: number;
  outsourceCompanyId?: string;
  /** Saved on the company; it is emailed the job details here. */
  outsourceEmail?: string;
  /** What the company is paid in total, excluding GST. */
  outsourceAmount?: number;
}

// Outbound update payload — matches UpdateWorkOrderRequest (site is fixed).
export interface UpdateWorkOrderInput extends OutsourceInput {
  poId: string;
  /** Rename the work order's site (optional). */
  siteName?: string;
  /** Where the site is; left out = unchanged. */
  googleMapsLink?: string;
  latitude?: number;
  longitude?: number;
  streetAddress?: string;
  /** Replaces the client amount's breakdown by task; left out = unchanged. */
  clientAmountLines?: { taskId: string; amount: number | null }[];
  clientAmountVersion?: string;
  description?: string;
  /** Optional first day the work order may schedule tasks (ISO date). */
  startDate?: string;
  startTime?: string;
  endTime?: string;
  numberOfCleaners?: number;
  numberOfSupervisors?: number;
  priceType?: WorkOrderPriceType;
  priceAmount?: number;
  cleaningAllocatedAmount?: number;
  cleaningAllocatedType?: WorkOrderPriceType;
  supervisionAllocatedAmount?: number;
  supervisionAllocatedType?: WorkOrderPriceType;
  status?: WorkOrderStatus;
  requiredCertificatesAllWorkers?: string[];
  requiredCertificatesAnyWorker?: string[];
}

/** Outbound client-portal request — matches ClientWorkOrderRequest. */
export interface ClientWorkOrderInput {
  siteId?: string;
  newSite?: boolean;
  siteName?: string;
  siteType?: string;
  googleMapsLink?: string;
  streetAddress?: string;
  latitude?: number | null;
  longitude?: number | null;
  siteContactName?: string;
  siteContactNumber?: string;
  /** The client's own PO reference (optional). */
  poId?: string;
  description: string;
  startDate?: string;
  startNote?: string;
  startTime?: string;
  endTime?: string;
}
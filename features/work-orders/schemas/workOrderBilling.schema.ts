import { z } from "zod";
import {
  WORK_ORDER_STATUS_VALUES,
  WorkOrderPriceTypeSchema,
  WorkOrderStatusSchema,
  type WorkOrderStatus,
} from "@/features/work-orders/schemas/workOrder.schema";

// Mirrors backend WorkOrderBillingService.Billing. Amounts exclude GST unless they say otherwise.
export const WorkOrderBillingSchema = z.object({
  workOrderId: z.string().uuid(),
  poId: z.string(),
  status: WorkOrderStatusSchema,
  description: z.string().nullish(),
  priceType: WorkOrderPriceTypeSchema.nullish(),
  clientAmount: z.number().nullish(),
  /** True when the client amount is the sum of an amount per task. */
  breakdown: z.boolean(),
  tasks: z.array(
    z.object({
      taskId: z.string().uuid(),
      name: z.string(),
      location: z.string(),
      days: z.number(),
      amount: z.number().nullish(),
    }),
  ),
  /** Amounts whose task has since been removed from the work order. */
  removed: z.array(z.object({ description: z.string(), amount: z.number() })),
  /** Missing until the client amount is a total rather than an hourly rate. */
  subtotal: z.number().nullish(),
  gst: z.number().nullish(),
  total: z.number().nullish(),
  version: z.string(),
});
export type WorkOrderBilling = z.infer<typeof WorkOrderBillingSchema>;

export interface SaveWorkOrderBillingInput {
  mode: "SINGLE" | "BREAKDOWN";
  amount?: number;
  lines?: { taskId: string; amount: number | null }[];
  version: string;
}

export const WorkOrderDocumentTypeSchema = z.enum(["QUOTATION", "INVOICE", "OUTSOURCE_QUOTATION"]);
export type WorkOrderDocumentType = z.infer<typeof WorkOrderDocumentTypeSchema>;
export const WORK_ORDER_DOCUMENT_LABELS: Record<WorkOrderDocumentType, string> = {
  QUOTATION: "Quotation",
  INVOICE: "Invoice",
  OUTSOURCE_QUOTATION: "Outsource quotation",
};

/** What the client can be sent: a quotation until the tasks are completed, an invoice from then on. */
export function sendableDocument(status: WorkOrderStatus): WorkOrderDocumentType {
  return WORK_ORDER_STATUS_VALUES.indexOf(status) >= WORK_ORDER_STATUS_VALUES.indexOf("TASKS_COMPLETED")
    ? "INVOICE"
    : "QUOTATION";
}

/** Whether the outsource company can still be sent a quotation. */
export function canQuoteOutsource(workOrder: { status: WorkOrderStatus; outsourceCompanyId?: string | null }): boolean {
  return !!workOrder.outsourceCompanyId && sendableDocument(workOrder.status) === "QUOTATION";
}

/** One attempt to email a quotation or invoice. */
export const WorkOrderDocumentSchema = z.object({
  id: z.string().uuid(),
  type: WorkOrderDocumentTypeSchema,
  number: z.string(),
  /** SENDING is only left behind when the server stopped before learning whether the email went out. */
  state: z.enum(["SENDING", "SENT", "FAILED"]),
  recipient: z.string(),
  subject: z.string(),
  issueDate: z.string(),
  subtotal: z.number(),
  gst: z.number(),
  total: z.number(),
  itemised: z.boolean(),
  fileName: z.string(),
  pageCount: z.number(),
  sentBy: z.string().nullish(),
  createdAt: z.string(),
  sentAt: z.string().nullish(),
  failureReason: z.string().nullish(),
});
export type WorkOrderDocument = z.infer<typeof WorkOrderDocumentSchema>;
export const WorkOrderDocumentListSchema = z.array(WorkOrderDocumentSchema);

export const WorkOrderDocumentEmailSchema = z.object({
  subject: z.string(),
  heading: z.string(),
  greeting: z.string(),
  paragraphs: z.array(z.string()),
  /** The last one is the total. */
  details: z.array(z.object({ label: z.string(), value: z.string(), href: z.string().nullish() })),
  attachment: z.string(),
  contact: z.string(),
  notice: z.string(),
});
export type WorkOrderDocumentEmail = z.infer<typeof WorkOrderDocumentEmailSchema>;

/** What would be sent now. While there are blockers the document fields are missing. */
export const WorkOrderDocumentPreviewSchema = z.object({
  type: WorkOrderDocumentTypeSchema,
  blockers: z.array(
    z.object({
      code: z.enum(["STATUS", "NO_AMOUNT", "HOURLY_RATE", "REMOVED_TASKS", "NO_DESCRIPTION", "NO_OUTSOURCE_AMOUNT"]),
      message: z.string(),
    }),
  ),
  warnings: z.array(z.string()),
  recipient: z.string().nullish(),
  previous: WorkOrderDocumentSchema.nullish(),
  number: z.string().nullish(),
  fileName: z.string().nullish(),
  email: WorkOrderDocumentEmailSchema.nullish(),
  emailHtml: z.string().nullish(),
  subtotal: z.number().nullish(),
  gst: z.number().nullish(),
  total: z.number().nullish(),
  pageCount: z.number().nullish(),
  /** Identifies exactly this document; given back to send it. */
  fingerprint: z.string().nullish(),
});
export type WorkOrderDocumentPreview = z.infer<typeof WorkOrderDocumentPreviewSchema>;

export const WorkOrderSentEmailSchema = z.object({
  document: WorkOrderDocumentSchema,
  email: WorkOrderDocumentEmailSchema,
  emailHtml: z.string(),
});

export const WORK_ORDER_AUDIT_CATEGORIES = ["DETAILS", "STATUS", "AMOUNT", "STAFF", "TASKS", "PHOTOS", "DOCUMENTS"] as const;
export type WorkOrderAuditCategory = (typeof WORK_ORDER_AUDIT_CATEGORIES)[number];
export const WORK_ORDER_AUDIT_LABELS: Record<WorkOrderAuditCategory, string> = {
  DETAILS: "Details",
  STATUS: "Status",
  AMOUNT: "Amounts",
  STAFF: "Staff",
  TASKS: "Tasks",
  PHOTOS: "Photos",
  DOCUMENTS: "Quotations & invoices",
};

/** Everything one person changed in one save. */
export const WorkOrderAuditEventSchema = z.object({
  id: z.string().uuid(),
  changedAt: z.string(),
  changedBy: z.string().nullish(),
  /** Missing when the system made the change. */
  changedByRole: z.string().nullish(),
  changes: z.array(
    z.object({
      category: z.enum(WORK_ORDER_AUDIT_CATEGORIES),
      item: z.string(),
      before: z.string().nullish(),
      after: z.string().nullish(),
    }),
  ),
});
export type WorkOrderAuditEvent = z.infer<typeof WorkOrderAuditEventSchema>;
export const WorkOrderAuditLogSchema = z.array(WorkOrderAuditEventSchema);

import { z } from "zod";
import { WorkOrderPriceTypeSchema, WorkOrderStatusSchema } from "@/features/work-orders/schemas/workOrder.schema";
import { WorkOrderDocumentSchema } from "@/features/work-orders/schemas/workOrderBilling.schema";

// Mirrors backend ClientInvoiceService. Amounts exclude GST unless they say otherwise.
export const ClientPeriodSchema = z.enum(["HOURLY", "DAILY", "WEEKLY", "MONTHLY", "YEARLY"]);
export type ClientPeriod = z.infer<typeof ClientPeriodSchema>;

export const InvoiceSiteSchema = z.object({
  siteId: z.string().uuid(),
  siteName: z.string(),
  clientName: z.string(),
  /** Missing until the site's client amount is set. */
  period: ClientPeriodSchema.nullish(),
  amount: z.number().nullish(),
  /** The last day that is already invoiced. */
  invoicedTo: z.string().nullish(),
});
export type InvoiceSite = z.infer<typeof InvoiceSiteSchema>;

export const ClientInvoiceLineSchema = z.object({
  /** Identifies the line: lines never overlap. */
  dateFrom: z.string(),
  dateTo: z.string(),
  period: ClientPeriodSchema,
  scheduled: z.boolean(),
  rate: z.number(),
  /** Hourly lines only. */
  hours: z.number().nullish(),
  amount: z.number(),
});
export type ClientInvoiceLine = z.infer<typeof ClientInvoiceLineSchema>;

/** Lines worked out for a period, not saved yet. */
export const GeneratedInvoiceSchema = z.object({
  siteId: z.string().uuid(),
  siteName: z.string(),
  from: z.string(),
  to: z.string(),
  lines: z.array(ClientInvoiceLineSchema),
  warnings: z.array(z.string()),
  /** Given back to save exactly these lines. */
  version: z.string(),
});
export type GeneratedInvoice = z.infer<typeof GeneratedInvoiceSchema>;

export const ClientInvoiceSchema = z.object({
  id: z.string().uuid(),
  number: z.string(),
  status: z.enum(["DRAFT", "SENT", "CANCELLED"]),
  siteId: z.string().uuid(),
  siteName: z.string(),
  clientName: z.string().nullish(),
  periodFrom: z.string(),
  periodTo: z.string(),
  subtotal: z.number(),
  gst: z.number(),
  total: z.number(),
  sentAt: z.string().nullish(),
  changedSinceSent: z.boolean(),
  createdAt: z.string(),
  createdBy: z.string().nullish(),
});
export type ClientInvoice = z.infer<typeof ClientInvoiceSchema>;

export const ClientInvoiceDetailSchema = z.object({
  invoice: ClientInvoiceSchema,
  lines: z.array(ClientInvoiceLineSchema),
  version: z.number(),
});
export type ClientInvoiceDetail = z.infer<typeof ClientInvoiceDetailSchema>;

/** A work order whose tasks are completed. */
export const InvoiceableOrderSchema = z.object({
  workOrderId: z.string().uuid(),
  poId: z.string(),
  siteName: z.string(),
  clientName: z.string(),
  status: WorkOrderStatusSchema,
  priceType: WorkOrderPriceTypeSchema.nullish(),
  clientAmount: z.number().nullish(),
  lastInvoice: WorkOrderDocumentSchema.nullish(),
});
export type InvoiceableOrder = z.infer<typeof InvoiceableOrderSchema>;

/** A line's hours (hourly) or amount, found by its first day. */
export interface ClientInvoiceLineInput {
  dateFrom: string;
  hours?: number;
  amount?: number;
}

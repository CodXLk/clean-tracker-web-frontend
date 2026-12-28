import { z } from "zod";

// Mirrors the Spring Boot NotificationType enum (all roles). "OTHER" is a
// frontend-only fallback so any future backend type degrades gracefully instead
// of throwing during response validation and breaking the whole list.
export const NotificationTypeSchema = z
  .enum([
    // Inventory
    "LOW_STOCK",
    "REQUEST_SUBMITTED",
    "REQUEST_APPROVED",
    "REQUEST_REJECTED",
    "DELIVERY_DISPATCHED",
    "DELIVERY_CONFIRMED",
    "DELIVERY_NEEDS_APPROVAL",
    "INVENTORY_EXPIRY",
    // Attendance / tasks / complaints (cleaner + management facing)
    "CHECKOUT_WITH_PENDING_TASKS",
    "FORCED_CHECKOUT",
    "ATTENDANCE_PAUSED",
    "ATTENDANCE_OFF_SHIFT",
    "CERTIFICATE_WAIVER_EXPIRED",
    "COMPLAINT_RAISED",
    "COMPLAINT_COMPLETED",
    "COMPLAINT_RESOLVED",
    "CLIENT_COMPLAINT_RAISED",
    "COMPLAINT_REOPENED",
    "COMPLAINT_FEEDBACK",
    "TASK_REDO_ASSIGNED",
    "TASK_ASSIGNED",
    // Work orders
    "WORK_ORDER_TASKS_COMPLETED",
    "WORK_ORDER_PENDING_REVIEW",
    "WORK_ORDER_COMPLETED",
    "WORK_ORDER_REQUESTED",
    // Slot assignment acceptance
    "ASSIGNMENT_APPROVAL_REQUESTED",
    "ASSIGNMENT_APPROVAL_PENDING_ALERT",
    // Leave
    "LEAVE_REQUESTED",
    "LEAVE_COVER_REQUESTED",
    "LEAVE_COVER_ACCEPTED",
    "LEAVE_APPROVED",
    "LEAVE_REJECTED",
    // Cleaner site shifts
    "SHIFT_PLAN_SUBMITTED",
    "SHIFT_PLAN_APPROVED",
    "SHIFT_PLAN_REJECTED",
    "SHIFT_ADJUSTED",
    "SHIFT_ADJUSTMENT_REQUESTED",
    "SHIFT_ADJUSTMENT_APPROVED",
    "SHIFT_ADJUSTMENT_REJECTED",
    "SHIFT_REMINDER",
    "HOURS_REVIEW_PENDING",
    "HOURS_APPROVAL_PENDING",
    "HOURS_REOPENED",
    // Compliance
    "DOCUMENT_UPLOADED",
    // Announcements from management
    "ANNOUNCEMENT",
    "ANNOUNCEMENT_URGENT",
    // Invoices
    "INVOICE_SUBMITTED",
    "INVOICE_APPROVED",
    "INVOICE_REJECTED",
    "INVOICE_REOPENED",
    // Support requests between cleaners
    "SUPPORT_REQUESTED",
    "SUPPORT_REQUEST_CREATED",
    "SUPPORT_ACCEPTED",
    "SUPPORT_DECLINED",
    "SUPPORT_CANCELLED",
    "SUPPORT_HOURS_REVIEW",
    "WORK_ORDER_CLIENT_REVIEWED",
    // Forward-compat fallback (never sent by the backend)
    "OTHER",
  ])
  .catch("OTHER");
export type NotificationType = z.infer<typeof NotificationTypeSchema>;

export const NotificationSchema = z.object({
  id: z.string().uuid(),
  type: NotificationTypeSchema,
  title: z.string(),
  message: z.string().nullable().optional(),
  read: z.boolean(),
  refType: z.string().nullable().optional(),
  refId: z.string().nullable().optional(),
  createdAt: z.string(),
});
export const NotificationListSchema = z.array(NotificationSchema);
export type Notification = z.infer<typeof NotificationSchema>;

export const UnreadCountSchema = z.object({ count: z.number() });

/** One phone push category (backend PushCategory), already filtered to the user's role. */
export const PushPreferenceSchema = z.object({
  category: z.string(),
  label: z.string(),
  mandatory: z.boolean(),
  enabled: z.boolean(),
});
export const PushPreferenceListSchema = z.array(PushPreferenceSchema);
export type PushPreference = z.infer<typeof PushPreferenceSchema>;

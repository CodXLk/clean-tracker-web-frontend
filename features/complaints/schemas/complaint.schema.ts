import { z } from "zod";

const toEmpty = z.string().nullish().transform((v) => v ?? "");

export const ComplaintPhotoSchema = z.object({
  id:          z.string(),
  url:         z.string(),
  contentType: z.string().nullish(),
});

export const ComplaintTaskSchema = z.object({
  taskId:   z.string(),
  taskName: z.string(),
  floor:    z.string().nullish(),
  area:     z.string().nullish(),
  date:     z.string(),
});

export const ComplaintEventSchema = z.object({
  // A plain string so a newer action (e.g. NOTE_UPDATED) never breaks parsing the list.
  action: z.string(),
  fromStatus: z.string().nullish(),
  toStatus: z.string().nullish(),
  actorName: z.string().nullish(),
  actorRole: z.string().nullish(),
  note: z.string().nullish(),
  at: z.string(),
});

export const ComplaintSchema = z.object({
  id:           z.string(),
  code:         z.string(),
  title:        z.string(),
  description:  toEmpty,
  siteId:       z.string().nullish(),
  site:         toEmpty,
  floor:        z.string().nullish(),
  area:         z.string().nullish(),
  status:       z.enum(["open", "in_progress", "resolved", "closed"]),
  priority:     z.enum(["high", "medium", "low"]),
  reporterRole: toEmpty,
  reporterName: z.string().nullish(),
  reportedAt:   z.string(),
  resolvedAt:   z.string().nullish(),
  resolvedBy:   z.string().nullish(),
  completedAt:  z.string().nullish(),
  completedBy:  z.string().nullish(),
  completionNote: z.string().nullish(),
  assignedTo:   z.string().optional(),
  tasks:        z.array(ComplaintTaskSchema).default([]),
  photos:       z.array(ComplaintPhotoSchema).default([]),
  completionPhotos: z.array(ComplaintPhotoSchema).default([]),
  previousCompletionPhotos: z.array(ComplaintPhotoSchema).default([]),
  cleaners:     z
    .array(
      z.object({
        id:        z.string(),
        firstName: z.string().nullish(),
        lastName:  z.string().nullish(),
      }),
    )
    .default([]),
  /** Must be completed before the cleaners' other tasks at the site (all client complaints). */
  critical: z.boolean().default(false),
  clientFeedback: z.string().nullish(),
  clientRating: z.number().nullish(),
  clientFeedbackAt: z.string().nullish(),
  history: z.array(ComplaintEventSchema).default([]),
});

export const ComplaintKpisSchema = z.object({
  open:       z.number(),
  inProgress: z.number(),
  resolved:   z.number(),
  total:      z.number(),
});

export const ComplaintsResponseSchema = z.object({
  complaints: z.array(ComplaintSchema),
  kpis:       ComplaintKpisSchema,
});

/** Payload the supervisor sends to raise a complaint against task occurrences. */
export const CreateComplaintSchema = z.object({
  occurrences: z
    .array(z.object({ taskId: z.string(), date: z.string() }))
    .min(1, "Select at least one task"),
  title:       z.string().optional(),
  description: z.string().optional(),
  priority:    z.enum(["high", "medium", "low"]).optional(),
});

export type ComplaintPhoto        = z.infer<typeof ComplaintPhotoSchema>;
export type ComplaintEvent        = z.infer<typeof ComplaintEventSchema>;
export type ComplaintTask         = z.infer<typeof ComplaintTaskSchema>;
export type Complaint             = z.infer<typeof ComplaintSchema>;
export type ComplaintKpis         = z.infer<typeof ComplaintKpisSchema>;
export type ComplaintsResponse    = z.infer<typeof ComplaintsResponseSchema>;
export type CreateComplaintInput  = z.infer<typeof CreateComplaintSchema>;

/** The client's sites with floors and areas, for raising a complaint. */
export const ClientSiteOptionSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** One-time work order site — can't be picked for a new work order. */
  oneTimeSite: z.boolean().optional().default(false),
  floors: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        areas: z.array(z.object({ id: z.string(), name: z.string() })).default([]),
      }),
    )
    .default([]),
});
export type ClientSiteOption = z.infer<typeof ClientSiteOptionSchema>;
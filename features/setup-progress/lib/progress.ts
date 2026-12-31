import { z } from "zod";

export const SetupItemSchema = z.object({
  key: z.string(),
  label: z.string(),
  done: z.boolean(),
  /** What is still missing, or a short note on something that is done. */
  detail: z.string().nullish(),
});
export type SetupItem = z.infer<typeof SetupItemSchema>;

export const SetupProgressSchema = z.object({
  id: z.string(),
  percent: z.number(),
  done: z.number(),
  total: z.number(),
  items: z.array(SetupItemSchema),
});
export type SetupProgress = z.infer<typeof SetupProgressSchema>;

export type SetupKind = "sites" | "workOrders";

/** What opens the place where a missing item is filled in. */
export interface SetupFix {
  label: string;
  run: () => void;
}

export const isReady = (p: SetupProgress) => p.percent === 100;

/** e.g. "3 of 8 sites need attention". */
export function attentionText(list: SetupProgress[], noun: string): string {
  const waiting = list.filter((p) => !isReady(p)).length;
  if (waiting === 0) return `Every ${noun} is fully set up.`;
  return `${waiting} of ${list.length} ${noun}${list.length === 1 ? "" : "s"} ${waiting === 1 ? "needs" : "need"} attention.`;
}

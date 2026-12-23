"use client";

import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { clientApi } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";

const optNum = z.number().nullable().optional();
const optStr = z.string().nullable().optional();

const RuleSchema = z.object({ key: z.string(), label: z.string(), weight: z.number(), text: z.string() });
export type RatingRule = z.infer<typeof RuleSchema>;

const RatingSchema = z.object({
  cleanerId: z.string().uuid(),
  name: z.string(),
  /** Out of 10; empty until there is enough work to rate. */
  score: optNum,
  label: z.string(),
  /** Shifts worked: one per site and day. */
  shifts: z.number(),
  minimumShifts: z.number(),
  from: optStr,
  to: optStr,
  previousScore: optNum,
  parts: z.array(z.object({ key: z.string(), label: z.string(), weight: z.number(), score: optNum, fact: z.string() })).default([]),
  complaints: z
    .array(z.object({ id: z.string(), title: z.string(), siteName: optStr, date: z.string(), fromClient: z.boolean(), points: z.number() }))
    .default([]),
});
export type CleanerRating = z.infer<typeof RatingSchema>;

const MyRatingSchema = z.object({ eligible: z.boolean(), rating: RatingSchema.nullable().optional(), rules: z.array(RuleSchema).default([]) });
const RatingPageSchema = z.object({ ratings: z.array(RatingSchema), rules: z.array(RuleSchema) });

/** Your own rating as a cleaner; `eligible` is false for everyone else. */
export function useMyRating(enabled = true) {
  return useQuery({
    queryKey: ["cleaner-ratings", "mine"],
    enabled,
    staleTime: 5 * 60_000,
    queryFn: async () => MyRatingSchema.parse((await clientApi.get(ENDPOINTS.cleanerRatings.mine)).data),
  });
}

/** All cleaners for management, the cleaners of their own sites for supervisors. */
export function useCleanerRatings() {
  return useQuery({
    queryKey: ["cleaner-ratings", "list"],
    queryFn: async () => RatingPageSchema.parse((await clientApi.get(ENDPOINTS.cleanerRatings.list)).data),
  });
}

export const scoreText = (score: number | null | undefined) => (score == null ? "New" : `${score.toFixed(1)}/10`);

/** How the rating moved in about a month; null when there is nothing to compare. */
export function trendText(r: CleanerRating): string | null {
  if (r.score == null || r.previousScore == null) return null;
  const change = Math.round((r.score - r.previousScore) * 10) / 10;
  if (change === 0) return "Same as a month ago";
  return `${change > 0 ? "Up" : "Down"} ${Math.abs(change).toFixed(1)} from a month ago`;
}

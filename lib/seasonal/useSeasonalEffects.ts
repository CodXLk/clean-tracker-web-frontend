"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { clientApi } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import { inSeason, type SeasonalEffect } from "@/lib/seasonal/seasons";

const EffectsSchema = z.object({ christmas: z.boolean(), newYear: z.boolean() });
export type SeasonalEffects = z.infer<typeof EffectsSchema>;

const key = ["seasonal-effects"] as const;

/** Which effects the super admin has switched on. */
export function useSeasonalEffects() {
  return useQuery({
    queryKey: key,
    staleTime: 5 * 60 * 1000,
    queryFn: async () => EffectsSchema.parse((await clientApi.get(ENDPOINTS.seasonalEffects)).data),
  });
}

export function useSetSeasonalEffect() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (change: Partial<SeasonalEffects>) => EffectsSchema.parse((await clientApi.put(ENDPOINTS.seasonalEffects, change)).data),
    onSuccess: (saved) => queryClient.setQueryData(key, saved),
  });
}

/** Whether an effect is switched on and it is the time of year for it. False until the switches are known. */
export function useSeason(effect: SeasonalEffect): boolean {
  const on = useSeasonalEffects().data?.[effect] ?? false;
  return on && inSeason(effect);
}

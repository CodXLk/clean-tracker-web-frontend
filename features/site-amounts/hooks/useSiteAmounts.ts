"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { clientApi } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import {
  AmountChangeSchema,
  MissingSiteSchema,
  SiteAmountsSchema,
  changesOf,
  changesSetAmount,
  formOf,
  laterDatesOf,
  requestOf,
  type AmountsForm,
  type SiteAmountsRequest,
} from "@/features/site-amounts/lib/amounts";

export const siteAmountKeys = {
  all: ["site-amounts"] as const,
  site: (id: string) => [...siteAmountKeys.all, "site", id] as const,
  missing: () => [...siteAmountKeys.all, "missing"] as const,
  changes: (id: string | null) => [...siteAmountKeys.all, "changes", id ?? "default"] as const,
};

/** Amounts decide what invoices and reports show, so those are refreshed with them. */
export function invalidateSiteAmounts(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: siteAmountKeys.all });
  void queryClient.invalidateQueries({ queryKey: ["invoices"] });
  void queryClient.invalidateQueries({ queryKey: ["reports"] });
}

export function useSiteAmounts(siteId: string | null | undefined, enabled = true) {
  return useQuery({
    queryKey: siteAmountKeys.site(siteId ?? ""),
    enabled: enabled && !!siteId,
    queryFn: async () => SiteAmountsSchema.parse((await clientApi.get(ENDPOINTS.siteAmounts.site(siteId!))).data),
  });
}

export function useSitesMissingAmounts(enabled = true) {
  return useQuery({
    queryKey: siteAmountKeys.missing(),
    enabled,
    queryFn: async () => z.array(MissingSiteSchema).parse((await clientApi.get(ENDPOINTS.siteAmounts.missing)).data),
  });
}

/** Every recorded change to a site's amounts (null = the company defaults), newest first. */
export function useAmountChanges(siteId: string | null, enabled: boolean) {
  return useQuery({
    queryKey: siteAmountKeys.changes(siteId),
    enabled,
    queryFn: async () =>
      z.array(AmountChangeSchema).parse(
        (await clientApi.get(siteId ? `${ENDPOINTS.siteAmounts.changes}?siteId=${siteId}` : ENDPOINTS.siteAmounts.changes)).data,
      ),
  });
}

export function useSaveSiteAmounts() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ siteId, request }: { siteId: string; request: SiteAmountsRequest }) =>
      SiteAmountsSchema.parse((await clientApi.put(ENDPOINTS.siteAmounts.site(siteId), request)).data),
    onSuccess: (saved) => {
      queryClient.setQueryData(siteAmountKeys.site(saved.siteId), saved);
      invalidateSiteAmounts(queryClient);
    },
  });
}

export type AmountPart = "CLIENT" | "CLEANING" | "SUPERVISION";

export function useRemoveSiteAmount() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ siteId, effectiveFrom, part }: { siteId: string; effectiveFrom: string; part: AmountPart }) => {
      await clientApi.delete(`${ENDPOINTS.siteAmounts.site(siteId)}?${new URLSearchParams({ effectiveFrom, part }).toString()}`);
    },
    onSuccess: () => invalidateSiteAmounts(queryClient),
  });
}

/**
 * Form state for a site's amounts: starts from what is saved, and builds the request with only what changed.
 * `newSiteFrom` is the effective date offered while the site doesn't exist yet.
 */
export function useAmountsForm(siteId: string | null | undefined, enabled = true, newSiteFrom = "") {
  const query = useSiteAmounts(siteId, enabled);
  const [draft, setDraft] = useState<AmountsForm | null>(null);
  const [draftFrom, setDraftFrom] = useState<string | null>(null);
  const [replaceLater, setReplaceLater] = useState(true);
  const [reason, setReason] = useState("");
  const current = siteId ? query.data : undefined;
  const form = draft ?? formOf(current);
  const from = draftFrom ?? (siteId ? current?.suggestedFrom : newSiteFrom) ?? "";
  const built = draft || draftFrom ? requestOf(form, current, from || undefined) : {};
  const later = laterDatesOf(built.request, current, from);
  const needsReason = changesSetAmount(built.request, current);
  return {
    query,
    current,
    form,
    setForm: setDraft,
    from,
    setFrom: setDraftFrom,
    changes: changesOf(built.request, current, from),
    later,
    replaceLater,
    setReplaceLater,
    needsReason,
    reason,
    setReason,
    reset: () => {
      setDraft(null);
      setDraftFrom(null);
      setReplaceLater(true);
      setReason("");
    },
    build: (): ReturnType<typeof requestOf> => {
      if (built.request && !from) return { error: "Choose the effective date of the amounts." };
      if (!built.request) return built;
      if (needsReason && !reason.trim()) return { error: "Add a reason for changing the amounts." };
      return { request: { ...built.request, ...(later.length > 0 && { replaceLater }), ...(reason.trim() && { reason: reason.trim() }) } };
    },
  };
}

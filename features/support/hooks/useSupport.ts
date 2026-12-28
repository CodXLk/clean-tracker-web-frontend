"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { clientApi } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import {
  SupportCandidateListSchema,
  SupportDayListSchema,
  SupportDaySchema,
  SupportInviteListSchema,
  SupportOptionListSchema,
  SupportRequestListSchema,
  type ApproveSupportDayInput,
  type CreateSupportInput,
  type SupportDayKey,
} from "@/features/support/schemas/support.schema";

const keys = {
  all: ["support"] as const,
  mine: () => [...keys.all, "mine"] as const,
  invites: () => [...keys.all, "invites"] as const,
  options: () => [...keys.all, "options"] as const,
  candidates: (siteId: string, workOrderId: string | null, from: string, to: string) =>
    [...keys.all, "candidates", siteId, workOrderId, from, to] as const,
  list: (siteId?: string) => [...keys.all, "list", siteId ?? "all"] as const,
  pendingDays: () => [...keys.all, "pending-days"] as const,
  day: (d: SupportDayKey) => [...keys.all, "day", d.siteId ?? null, d.workOrderId ?? null, d.date ?? null] as const,
};

/** Support requests I made. */
export function useMySupport(enabled = true) {
  return useQuery({
    queryKey: keys.mine(),
    enabled,
    queryFn: async () => SupportRequestListSchema.parse((await clientApi.get(ENDPOINTS.support.mine)).data),
  });
}

/** Colleagues asking for my help, and the help I accepted. */
export function useSupportInvites(enabled = true) {
  return useQuery({
    queryKey: keys.invites(),
    enabled,
    queryFn: async () => SupportInviteListSchema.parse((await clientApi.get(ENDPOINTS.support.invites)).data),
    refetchInterval: 60_000,
  });
}

export function useSupportOptions(enabled = true) {
  return useQuery({
    queryKey: keys.options(),
    enabled,
    queryFn: async () => SupportOptionListSchema.parse((await clientApi.get(ENDPOINTS.support.options)).data),
  });
}

export function useSupportCandidates(input: { siteId?: string; workOrderId?: string | null; from: string; to: string }, enabled = true) {
  const { siteId = "", workOrderId = null, from, to } = input;
  return useQuery({
    queryKey: keys.candidates(siteId, workOrderId, from, to),
    enabled: enabled && !!siteId && !!from && !!to && from <= to,
    queryFn: async () => {
      const { data } = await clientApi.get(ENDPOINTS.support.candidates, {
        params: { siteId, from, to, ...(workOrderId ? { workOrderId } : {}) },
      });
      return SupportCandidateListSchema.parse(data);
    },
  });
}

/** Management: every request (or one site's). Supervisors get their own sites. */
export function useSupportRequests(siteId?: string, enabled = true) {
  return useQuery({
    queryKey: keys.list(siteId),
    enabled,
    queryFn: async () => {
      const { data } = await clientApi.get(ENDPOINTS.support.list, { params: siteId ? { siteId } : undefined });
      return SupportRequestListSchema.parse(data);
    },
  });
}

export function usePendingSupportDays(enabled = true) {
  return useQuery({
    queryKey: keys.pendingDays(),
    enabled,
    queryFn: async () => SupportDayListSchema.parse((await clientApi.get(ENDPOINTS.support.pendingDays)).data),
  });
}

export function useSupportDay(day: SupportDayKey | null) {
  return useQuery({
    queryKey: keys.day(day ?? {}),
    enabled: !!day,
    queryFn: async () => {
      const { data } = await clientApi.get(ENDPOINTS.support.days, {
        params: {
          ...(day?.siteId ? { siteId: day.siteId } : {}),
          ...(day?.workOrderId ? { workOrderId: day.workOrderId } : {}),
          ...(day?.date ? { date: day.date } : {}),
        },
      });
      return SupportDaySchema.parse(data);
    },
  });
}

/** Answers change which sites and tasks a cleaner has, so those lists refresh too. */
function useRefreshSupport() {
  const qc = useQueryClient();
  return () => {
    for (const key of [keys.all, ["attendance"], ["tasks"], ["dashboard"], ["notifications"]]) {
      void qc.invalidateQueries({ queryKey: key });
    }
  };
}

export function useCreateSupport() {
  const refresh = useRefreshSupport();
  return useMutation({
    mutationFn: async (input: CreateSupportInput) => {
      await clientApi.post(ENDPOINTS.support.create, input);
    },
    onSuccess: refresh,
  });
}

export function useAnswerSupport() {
  const refresh = useRefreshSupport();
  return useMutation({
    mutationFn: async ({ id, accept, note }: { id: string; accept: boolean; note?: string }) => {
      if (accept) await clientApi.post(ENDPOINTS.support.accept(id));
      else await clientApi.post(ENDPOINTS.support.decline(id), { note: note?.trim() || null });
    },
    // A cancelled or finished request can't be answered any more: refresh on failure too.
    onSettled: refresh,
  });
}

export function useCancelSupport() {
  const refresh = useRefreshSupport();
  return useMutation({
    mutationFn: async (id: string) => {
      await clientApi.post(ENDPOINTS.support.cancel(id));
    },
    onSettled: refresh,
  });
}

export function useApproveSupportDay() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: ApproveSupportDayInput) => {
      await clientApi.post(ENDPOINTS.support.approveDay, input);
    },
    onSuccess: () => {
      for (const key of [keys.all, ["invoices"], ["work-ledger"], ["work-orders"], ["notifications"]]) {
        void qc.invalidateQueries({ queryKey: key });
      }
    },
  });
}

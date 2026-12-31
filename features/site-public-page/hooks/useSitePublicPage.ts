"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { clientApi } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import { ManagedSitePageSchema, nameFromFile } from "@/features/site-public-page/schemas/sitePublicPage.schema";

const pageKey = (siteId: string) => ["site-public-page", siteId] as const;

/** Management only. The first request gives the site its address. */
export function useSitePublicPage(siteId: string) {
  return useQuery({
    queryKey: pageKey(siteId),
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      const { data } = await clientApi.get(ENDPOINTS.sites.publicPage(siteId));
      return ManagedSitePageSchema.parse(data);
    },
  });
}

export function useSetSitePageEnabled(siteId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (enabled: boolean) => {
      const { data } = await clientApi.put(ENDPOINTS.sites.publicPage(siteId), { enabled });
      return ManagedSitePageSchema.parse(data);
    },
    onSuccess: (page) => queryClient.setQueryData(pageKey(siteId), page),
  });
}

export function useAddSafetySheet(siteId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (file: File) => {
      const form = new FormData();
      form.append("chemicalName", nameFromFile(file.name));
      form.append("file", file);
      await clientApi.post(ENDPOINTS.sites.safetySheets(siteId), form, { headers: { "Content-Type": "multipart/form-data" } });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: pageKey(siteId) }),
  });
}

export function useRenameSafetySheet(siteId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, chemicalName }: { id: string; chemicalName: string }) => {
      await clientApi.put(ENDPOINTS.sites.safetySheet(siteId, id), { chemicalName });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: pageKey(siteId) }),
  });
}

export function useDeleteSafetySheet(siteId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await clientApi.delete(ENDPOINTS.sites.safetySheet(siteId, id));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: pageKey(siteId) }),
  });
}

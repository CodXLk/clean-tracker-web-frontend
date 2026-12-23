"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { clientApi } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import {
  SiteListSchema,
  SiteSchema,
  type Site,
  type SiteFormInput,
} from "@/features/user-management/schemas/site.schema";
import { invalidateSiteAmounts } from "@/features/site-amounts/hooks/useSiteAmounts";
import type { SiteAmountsRequest } from "@/features/site-amounts/lib/amounts";
import { areaKeys, floorKeys, siteKeys } from "./keys";

/** The site form plus its amounts, when they were entered or changed. */
export type SiteSaveInput = SiteFormInput & { amounts?: SiteAmountsRequest };

function toPayload(input: SiteSaveInput): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    clientCompanyId: input.clientCompanyId,
    clientId: input.clientId,
    name: input.name.trim(),
    siteType: input.siteType ?? "GENERAL",
    numberOfCleaners: input.numberOfCleaners ?? 1,
  };
  if (input.contactPersonName) payload.contactPersonName = input.contactPersonName.trim();
  if (input.contactNumber) payload.contactNumber = input.contactNumber.trim();
  if (input.googleMapsLink) payload.googleMapsLink = input.googleMapsLink.trim();
  if (input.streetAddress) payload.streetAddress = input.streetAddress.trim();
  if (input.latitude != null) payload.latitude = input.latitude;
  if (input.longitude != null) payload.longitude = input.longitude;
  if (input.geofenceRadiusMeters != null) payload.geofenceRadiusMeters = input.geofenceRadiusMeters;
  if (input.nfcTagId && input.nfcTagId.trim()) payload.nfcTagId = input.nfcTagId.trim();
  if (input.startDate) payload.startDate = input.startDate;
  if (input.endDate) payload.endDate = input.endDate;
  payload.workingDays = input.workingDays ?? [];
  const timeMode = input.generalTaskTimeMode ?? "SINGLE";
  payload.generalTaskTimeMode = timeMode;
  if (timeMode === "PER_DAY") {
    // Only send days (that are working days) with a complete start+end window.
    const working = new Set(input.workingDays ?? []);
    payload.generalTaskDayTimes = (input.generalTaskDayTimes ?? [])
      .filter((d) => d.startTime && d.endTime && working.has(d.dayOfWeek))
      .map((d) => ({ dayOfWeek: d.dayOfWeek, startTime: d.startTime, endTime: d.endTime }));
  } else {
    payload.generalTaskDayTimes = [];
    if (input.generalTaskStartTime) payload.generalTaskStartTime = input.generalTaskStartTime;
    if (input.generalTaskEndTime) payload.generalTaskEndTime = input.generalTaskEndTime;
  }
  payload.requiredCertificates = input.requiredCertificates ?? [];
  payload.clientSiteManagementEnabled = input.clientSiteManagementEnabled ?? false;
  payload.worksOnPublicHolidays = input.worksOnPublicHolidays ?? false;
  payload.timezone = input.timezone || "Australia/Melbourne";
  // Every site keeps a minimum; leaving it out lets the backend apply its configured default.
  if (input.minimumWorkMinutes != null && input.minimumWorkMinutes > 0) {
    payload.minimumWorkMinutes = input.minimumWorkMinutes;
  }
  payload.minimumWorkMandatory = input.minimumWorkMandatory ?? false;
  payload.workOrderSite = input.workOrderSite ?? false;
  payload.cleaningTemplates = (input.cleaningTemplates ?? [])
    .filter((t) => t.templateId)
    .map((t) => ({ templateId: t.templateId, profileIndexes: t.profileIndexes ?? [] }));
  if (input.amounts) payload.amounts = input.amounts;
  return payload;
}

async function fetchSites(): Promise<Site[]> {
  const { data } = await clientApi.get(ENDPOINTS.sites.list);
  return SiteListSchema.parse(data);
}

export function useSites(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: siteKeys.lists(),
    queryFn: fetchSites,
    enabled: options?.enabled ?? true,
  });
}

/** Sites the logged-in CLIENT may view in the Client Site Management portal (flag-enabled). */
export function useClientPortalSites(enabled = true) {
  return useQuery({
    queryKey: [...siteKeys.lists(), "client-portal"],
    enabled,
    queryFn: async (): Promise<Site[]> => {
      const { data } = await clientApi.get(ENDPOINTS.sites.clientPortal);
      return SiteListSchema.parse(data);
    },
  });
}

export function useCreateSite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: SiteSaveInput) => {
      const { data } = await clientApi.post(ENDPOINTS.sites.create, toPayload(input));
      return SiteSchema.parse(data);
    },
    onSuccess: () => {
      invalidateSiteAmounts(queryClient);
      return queryClient.invalidateQueries({ queryKey: siteKeys.lists() });
    },
  });
}

export function useUpdateSite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id: string; input: SiteSaveInput }) => {
      const { data } = await clientApi.put(ENDPOINTS.sites.byId(id), toPayload(input));
      return SiteSchema.parse(data);
    },
    onSuccess: () => {
      invalidateSiteAmounts(queryClient);
      return queryClient.invalidateQueries({ queryKey: siteKeys.lists() });
    },
  });
}

export function useDeleteSite() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await clientApi.delete(ENDPOINTS.sites.byId(id));
    },
    // Deleting a site cascades conceptually to its floors and areas — the backend blocks
    // the delete while floors exist, but keep both lists fresh regardless.
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: siteKeys.lists() });
      queryClient.invalidateQueries({ queryKey: floorKeys.all });
      queryClient.invalidateQueries({ queryKey: areaKeys.all });
    },
  });
}

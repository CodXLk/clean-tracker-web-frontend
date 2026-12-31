"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { clientApi } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import {
  ClientInvoiceDetailSchema,
  ClientInvoiceSchema,
  GeneratedInvoiceSchema,
  InvoiceableOrderSchema,
  InvoiceSiteSchema,
  type ClientInvoiceLineInput,
} from "@/features/client-invoices/schemas/clientInvoice.schema";

/** Under the invoices key, which changes to a site's amounts also refresh. */
const key = (...parts: string[]) => ["invoices", "client", ...parts];

/** Sites that can be invoiced. Management only, like everything here. */
export function useInvoiceSites() {
  return useQuery({
    queryKey: key("sites"),
    refetchOnMount: "always",
    queryFn: async () => {
      const { data } = await clientApi.get(ENDPOINTS.clientInvoices.sites);
      return z.array(InvoiceSiteSchema).parse(data);
    },
  });
}

export function useClientInvoices() {
  return useQuery({
    queryKey: key("list"),
    refetchOnMount: "always",
    queryFn: async () => {
      const { data } = await clientApi.get(ENDPOINTS.clientInvoices.list);
      return z.array(ClientInvoiceSchema).parse(data);
    },
  });
}

export function useClientInvoice(id: string) {
  return useQuery({
    queryKey: key("detail", id),
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      const { data } = await clientApi.get(ENDPOINTS.clientInvoices.byId(id));
      return ClientInvoiceDetailSchema.parse(data);
    },
  });
}

/** Under the work orders key, so any change to a work order refreshes it. */
export function useInvoiceableOrders() {
  return useQuery({
    queryKey: ["work-orders", "invoiceable"],
    refetchOnMount: "always",
    queryFn: async () => {
      const { data } = await clientApi.get(ENDPOINTS.clientInvoices.workOrders);
      return z.array(InvoiceableOrderSchema).parse(data);
    },
  });
}

/** Works out the lines of a period; nothing is saved. */
export function useGenerateInvoice() {
  return useMutation({
    mutationFn: async (input: { siteId: string; from: string; to: string }) => {
      const { data } = await clientApi.post(ENDPOINTS.clientInvoices.generate, input);
      return GeneratedInvoiceSchema.parse(data);
    },
  });
}

export function useCreateClientInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { siteId: string; from: string; to: string; version: string; lines: ClientInvoiceLineInput[] }) => {
      const { data } = await clientApi.post(ENDPOINTS.clientInvoices.list, input);
      return ClientInvoiceDetailSchema.parse(data);
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: key() }),
  });
}

export function useUpdateClientInvoice(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { version: number; lines: ClientInvoiceLineInput[] }) => {
      const { data } = await clientApi.put(ENDPOINTS.clientInvoices.byId(id), input);
      return ClientInvoiceDetailSchema.parse(data);
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: key() }),
  });
}

export function useCancelClientInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason?: string }) => {
      const { data } = await clientApi.post(ENDPOINTS.clientInvoices.cancel(id), { reason });
      return ClientInvoiceDetailSchema.parse(data);
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: key() }),
  });
}

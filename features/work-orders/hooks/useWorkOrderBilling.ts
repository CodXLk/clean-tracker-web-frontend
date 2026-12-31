"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { clientApi } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";
import { subjectKey, subjectPaths, type DocumentSubject } from "@/features/work-orders/lib/documentSubject";
import {
  WorkOrderAuditLogSchema,
  WorkOrderBillingSchema,
  WorkOrderDocumentListSchema,
  WorkOrderDocumentPreviewSchema,
  WorkOrderDocumentSchema,
  WorkOrderSentEmailSchema,
  type SaveWorkOrderBillingInput,
  type WorkOrderDocumentType,
} from "@/features/work-orders/schemas/workOrderBilling.schema";

/** Under the work orders key, so any change to a work order refreshes these too. */
const key = (...parts: string[]) => ["work-orders", ...parts];

/** Management only. Always reloaded when opened: tasks are also changed from Operations. */
export function useWorkOrderBilling(id: string | undefined) {
  return useQuery({
    queryKey: key("billing", id ?? ""),
    enabled: !!id,
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      const { data } = await clientApi.get(ENDPOINTS.workOrders.billing(id!));
      return WorkOrderBillingSchema.parse(data);
    },
  });
}

export function useSaveWorkOrderBilling(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: SaveWorkOrderBillingInput) => {
      const { data } = await clientApi.put(ENDPOINTS.workOrders.billing(id), input);
      return WorkOrderBillingSchema.parse(data);
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: key() }),
  });
}

/** Every change to a work order or client invoice, newest first. */
export function useAuditLog(subject: DocumentSubject) {
  return useQuery({
    queryKey: [...subjectKey(subject), "audit-log", subject.id],
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      const { data } = await clientApi.get(subjectPaths(subject).auditLog);
      return WorkOrderAuditLogSchema.parse(data);
    },
  });
}

export function useSentDocuments(subject: DocumentSubject) {
  return useQuery({
    queryKey: [...subjectKey(subject), "documents", subject.id],
    staleTime: 0,
    refetchOnMount: "always",
    queryFn: async () => {
      const { data } = await clientApi.get(subjectPaths(subject).documents);
      return WorkOrderDocumentListSchema.parse(data);
    },
  });
}

/** What would be emailed now; never reused from an earlier visit. */
export function useDocumentPreview(subject: DocumentSubject, type: WorkOrderDocumentType, enabled = true) {
  return useQuery({
    queryKey: [...subjectKey(subject), "document-preview", subject.id, type],
    enabled,
    staleTime: 0,
    gcTime: 0,
    queryFn: async () => {
      const { data } = await clientApi.get(subjectPaths(subject).preview(type));
      return WorkOrderDocumentPreviewSchema.parse(data);
    },
  });
}

export function useSendDocument(subject: DocumentSubject) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: { type: WorkOrderDocumentType; recipient: string; fingerprint: string }) => {
      const { data } = await clientApi.post(subjectPaths(subject).documents, input);
      return WorkOrderDocumentSchema.parse(data);
    },
    // Also after a failure: the attempt is in the email log, or the preview was out of date.
    onSettled: () => void queryClient.invalidateQueries({ queryKey: subjectKey(subject) }),
  });
}

/** Sets what the outsource company is paid, excluding GST. */
export function useSaveOutsourceAmount(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (amount: number) => {
      await clientApi.put(ENDPOINTS.workOrders.outsourceAmount(id), { amount });
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: key() }),
  });
}

/** Emails the job details to the outsource company again. */
export function useEmailOutsourceCompany() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await clientApi.post(ENDPOINTS.workOrders.outsourceEmail(id), {});
    },
    onSettled: () => void queryClient.invalidateQueries({ queryKey: key() }),
  });
}

export function useWorkOrderSentEmail(documentId: string) {
  return useQuery({
    queryKey: key("sent-email", documentId),
    staleTime: Infinity,
    queryFn: async () => {
      const { data } = await clientApi.get(ENDPOINTS.workOrders.documentEmail(documentId));
      return WorkOrderSentEmailSchema.parse(data);
    },
  });
}

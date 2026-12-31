import { ENDPOINTS } from "@/lib/api/endpoints";
import type { WorkOrderDocumentType } from "@/features/work-orders/schemas/workOrderBilling.schema";

/** What quotations and invoices are sent for: a work order, or a client invoice of a site. */
export type DocumentSubject =
  | { kind: "workOrder"; id: string; poId: string }
  | { kind: "siteInvoice"; id: string; number: string };

export function subjectName(subject: DocumentSubject): string {
  return subject.kind === "workOrder" ? `Work order ${subject.poId}` : `Invoice ${subject.number}`;
}

/** The query keys everything about it is cached under. */
export function subjectKey(subject: DocumentSubject): string[] {
  return subject.kind === "workOrder" ? ["work-orders"] : ["invoices", "client"];
}

export function subjectPaths(subject: DocumentSubject) {
  const { id } = subject;
  if (subject.kind === "siteInvoice") {
    const e = ENDPOINTS.clientInvoices;
    return {
      auditLog: e.auditLog(id),
      documents: e.documents(id),
      preview: () => e.documentPreview(id),
      previewPdf: () => e.documentPreviewPdf(id),
      previewPage: (_type: WorkOrderDocumentType, page: number) => e.documentPreviewPage(id, page),
    };
  }
  const e = ENDPOINTS.workOrders;
  return {
    auditLog: e.auditLog(id),
    documents: e.documents(id),
    preview: (type: WorkOrderDocumentType) => e.documentPreview(id, type),
    previewPdf: (type: WorkOrderDocumentType) => e.documentPreviewPdf(id, type),
    previewPage: (type: WorkOrderDocumentType, page: number) => e.documentPreviewPage(id, type, page),
  };
}

"use client";

import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";
import { clientApi } from "@/lib/api/client";
import { ENDPOINTS } from "@/lib/api/endpoints";

export type ReportType = "profit" | "income" | "expense";
export type ReportScope = "ALL_SITES" | "GENERAL_SITES" | "WORK_ORDER_SITES" | "SITE";

export interface ReportFilters {
  from: string;
  to: string;
  scope: ReportScope;
  siteId?: string;
  clientId?: string;
  siteType?: string;
}

const money = z.union([z.number(), z.string()]).nullable().optional().transform((v) => (v == null ? null : Number(v)));
const amount = z.union([z.number(), z.string()]).transform((v) => Number(v));
const optStr = z.string().nullable().optional();

const TotalsSchema = z.object({
  contractIncome: amount,
  workOrderIncome: amount,
  totalIncome: amount,
  cleanerLabour: amount,
  supervisorLabour: amount,
  items: amount,
  other: amount,
  totalExpenses: amount,
  profit: amount,
  marginPercent: money,
  invoicedLabour: amount,
  allocatedLabour: amount,
});
export type ReportTotals = z.infer<typeof TotalsSchema>;

const SiteRowSchema = z.object({
  siteId: z.string().uuid().nullable().optional(),
  siteName: z.string(),
  clientName: optStr,
  category: optStr,
  siteType: optStr,
  amounts: TotalsSchema,
});
export type ReportSiteRow = z.infer<typeof SiteRowSchema>;

const IncomeLineSchema = z.object({
  date: z.string(),
  periodTo: optStr,
  siteId: z.string().uuid().nullable().optional(),
  siteName: z.string(),
  clientName: optStr,
  source: z.string(),
  reference: optStr,
  description: optStr,
  quantity: money,
  unit: optStr,
  rate: money,
  amount: amount,
});
export type IncomeLine = z.infer<typeof IncomeLineSchema>;

const ExpenseLineSchema = z.object({
  date: z.string(),
  periodTo: optStr,
  siteId: z.string().uuid().nullable().optional(),
  siteName: z.string(),
  category: z.string(),
  payee: optStr,
  description: optStr,
  quantity: money,
  unit: optStr,
  unitCost: money,
  amount: amount,
  /** INVOICED or ALLOCATED (not on an approved invoice yet) for labour. */
  basis: optStr,
});
export type ExpenseLine = z.infer<typeof ExpenseLineSchema>;

export const ReportSchema = z.object({
  type: z.string(),
  filters: z.object({
    from: z.string(),
    to: z.string(),
    scope: z.string(),
    scopeLabel: z.string(),
    siteId: optStr,
    siteName: optStr,
    clientId: optStr,
    clientName: optStr,
    siteType: optStr,
  }),
  totals: TotalsSchema,
  sites: z.array(SiteRowSchema),
  income: z.array(IncomeLineSchema),
  expenses: z.array(ExpenseLineSchema),
  notes: z.array(z.string()),
  generatedAt: z.string(),
});
export type Report = z.infer<typeof ReportSchema>;

const ContractRateSchema = z.object({
  id: z.string().uuid(),
  effectiveFrom: z.string(),
  period: z.enum(["HOURLY", "DAILY", "WEEKLY", "MONTHLY", "YEARLY"]),
  amount: amount,
  note: optStr,
});
export type ContractRate = z.infer<typeof ContractRateSchema>;

const SiteContractSchema = z.object({
  siteId: z.string().uuid(),
  siteName: z.string(),
  clientId: z.string().uuid().nullable().optional(),
  clientName: optStr,
  category: z.string(),
  siteType: optStr,
  current: ContractRateSchema.nullable().optional(),
  rates: z.array(ContractRateSchema),
});
export type SiteContract = z.infer<typeof SiteContractSchema>;

export const EXPENSE_CATEGORIES = [
  "EQUIPMENT", "SUPPLIES", "TRAVEL", "VEHICLE", "SUBCONTRACTOR", "UTILITIES", "ADMINISTRATION", "OTHER",
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

const OtherExpenseSchema = z.object({
  id: z.string().uuid(),
  expenseDate: z.string(),
  amount: amount,
  category: z.enum(EXPENSE_CATEGORIES),
  description: z.string(),
  reference: optStr,
  siteId: z.string().uuid().nullable().optional(),
  siteName: optStr,
});
export type OtherExpense = z.infer<typeof OtherExpenseSchema>;

export const reportKeys = {
  all: ["reports"] as const,
  report: (type: ReportType, filters: ReportFilters) => [...reportKeys.all, "report", type, filters] as const,
  contracts: () => [...reportKeys.all, "contracts"] as const,
  expenses: (from: string, to: string) => [...reportKeys.all, "expenses", from, to] as const,
};

/** The filters as query parameters (only the ones in use). */
export function reportParams(filters: ReportFilters): URLSearchParams {
  const params = new URLSearchParams({ from: filters.from, to: filters.to, scope: filters.scope });
  if (filters.scope === "SITE" && filters.siteId) params.set("siteId", filters.siteId);
  if (filters.clientId) params.set("clientId", filters.clientId);
  if (filters.siteType) params.set("siteType", filters.siteType);
  return params;
}

export function useReport(type: ReportType, filters: ReportFilters | null) {
  return useQuery({
    queryKey: reportKeys.report(type, filters ?? { from: "", to: "", scope: "ALL_SITES" }),
    enabled: !!filters,
    placeholderData: keepPreviousData,
    retry: false,
    queryFn: async (): Promise<Report> => {
      const { data } = await clientApi.get(`${ENDPOINTS.reports.report(type)}?${reportParams(filters!).toString()}`);
      return ReportSchema.parse(data);
    },
  });
}

/** Downloads a report file; resolves to an error message, or null once the download has started. */
export async function downloadReport(type: ReportType, format: "xlsx" | "pdf", filters: ReportFilters): Promise<string | null> {
  const response = await fetch(`/api${ENDPOINTS.reports.export(type, format)}?${reportParams(filters).toString()}`, {
    cache: "no-store",
  });
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { message?: string } | null;
    return body?.message ?? "The report couldn't be downloaded.";
  }
  const disposition = response.headers.get("content-disposition") ?? "";
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(disposition)?.[1];
  const plain = /filename="?([^";]+)"?/i.exec(disposition)?.[1];
  const name = encoded ? decodeURIComponent(encoded) : plain && !plain.startsWith("=?") ? plain : `Primeway-${type}-report.${format}`;
  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return null;
}

export function useSiteContracts(enabled = true) {
  return useQuery({
    queryKey: reportKeys.contracts(),
    enabled,
    queryFn: async (): Promise<SiteContract[]> => {
      const { data } = await clientApi.get(ENDPOINTS.reports.contracts);
      return z.array(SiteContractSchema).parse(data);
    },
  });
}

/** Expense changes alter every report: refresh them all. */
function invalidateReports(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: reportKeys.all });
}


export function useOtherExpenses(from: string, to: string, enabled = true) {
  return useQuery({
    queryKey: reportKeys.expenses(from, to),
    enabled: enabled && !!from && !!to && from <= to,
    retry: false,
    queryFn: async (): Promise<OtherExpense[]> => {
      const { data } = await clientApi.get(`${ENDPOINTS.reports.expenses}?${new URLSearchParams({ from, to }).toString()}`);
      return z.array(OtherExpenseSchema).parse(data);
    },
  });
}

export interface OtherExpenseInput {
  expenseDate: string;
  amount: number;
  category: ExpenseCategory;
  description: string;
  reference?: string;
  siteId?: string | null;
}

export function useSaveOtherExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, input }: { id?: string; input: OtherExpenseInput }) => {
      if (id) await clientApi.put(ENDPOINTS.reports.expense(id), input);
      else await clientApi.post(ENDPOINTS.reports.expenses, input);
    },
    onSuccess: () => invalidateReports(queryClient),
  });
}

export function useDeleteOtherExpense() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      await clientApi.delete(ENDPOINTS.reports.expense(id));
    },
    onSuccess: () => invalidateReports(queryClient),
  });
}

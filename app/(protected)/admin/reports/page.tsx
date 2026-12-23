"use client";

import { useState } from "react";
import { useMe } from "@/features/auth/hooks/useMe";
import { canViewReports } from "@/lib/auth/roles";
import { ContractsPanel } from "@/features/reports/components/ContractsPanel";
import { ExpensesPanel } from "@/features/reports/components/ExpensesPanel";
import { ReportFiltersBar, filtersProblem } from "@/features/reports/components/ReportFiltersBar";
import { ReportView } from "@/features/reports/components/ReportView";
import { useSiteContracts, type ReportFilters, type ReportType } from "@/features/reports/hooks/useReports";
import { DATE_PRESETS } from "@/features/reports/lib/format";
import { cn } from "@/lib/utils/cn";

const TABS = [
  { id: "profit", label: "Profit" },
  { id: "income", label: "Income" },
  { id: "expense", label: "Expenses" },
  { id: "contracts", label: "Site amounts" },
  { id: "other", label: "Other expenses" },
] as const;
type Tab = (typeof TABS)[number]["id"];

/** Income, expense and profit reports with Excel/PDF downloads, plus the inputs behind them. Super/company admins only. */
export default function ReportsPage() {
  const { data: me, isLoading } = useMe();
  const allowed = canViewReports(me?.role);
  const [tab, setTab] = useState<Tab>("profit");
  const [filters, setFilters] = useState<ReportFilters>(() => ({ ...DATE_PRESETS[0]!.range(), scope: "ALL_SITES" }));
  const sites = useSiteContracts(allowed);

  if (isLoading) return null;
  if (!allowed) {
    return (
      <div className="p-6 lg:p-8">
        <p className="mx-auto max-w-7xl rounded-2xl bg-white p-6 text-sm text-grey-600 shadow-sm">
          Reports are available to super admins and company admins only.
        </p>
      </div>
    );
  }

  const isReport = tab === "profit" || tab === "income" || tab === "expense";
  const problem = filtersProblem(filters);

  return (
    <div className="p-6 lg:p-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-4">
        <p className="text-sm text-grey-500">
          Income comes from the sites&apos; client amounts and completed work orders. Labour uses approved and paid cleaner
          and supervisor invoices; days not invoiced yet count at the site&apos;s allocated amounts. Items delivered to sites
          and other expenses you record here are added.
        </p>
        <div className="flex flex-wrap gap-2" role="tablist">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                tab === t.id ? "bg-primary text-white" : "bg-white text-grey-700 hover:bg-grey-100",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        {isReport && (
          <>
            <ReportFiltersBar value={filters} onChange={setFilters} sites={sites.data ?? []} sitesLoading={sites.isLoading} />
            {problem ? (
              <p role="alert" className="rounded-2xl bg-white p-6 text-sm text-grey-600 shadow-sm">{problem}</p>
            ) : (
              <ReportView type={tab as ReportType} filters={filters} />
            )}
          </>
        )}
        {tab === "contracts" && <ContractsPanel />}
        {tab === "other" && <ExpensesPanel />}
      </div>
    </div>
  );
}

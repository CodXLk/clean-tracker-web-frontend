"use client";

import { useState } from "react";
import { AlertTriangle, Download, FileSpreadsheet, FileText } from "lucide-react";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import {
  downloadReport,
  useReport,
  type ExpenseLine,
  type IncomeLine,
  type ReportFilters,
  type ReportSiteRow,
  type ReportTotals,
  type ReportType,
} from "@/features/reports/hooks/useReports";
import { aud, span } from "@/features/reports/lib/format";
import { cn } from "@/lib/utils/cn";

const TITLES: Record<ReportType, string> = {
  profit: "Profit report",
  income: "Income report",
  expense: "Expense report",
};

interface Column<T> {
  heading: string;
  render: (row: T) => React.ReactNode;
  numeric?: boolean;
  total?: (totals: ReportTotals) => React.ReactNode;
}

function siteColumns(type: ReportType): Column<ReportSiteRow>[] {
  const cols: Column<ReportSiteRow>[] = [
    { heading: "Site", render: (r) => <span className="font-medium text-ink">{r.siteName}</span>, total: () => "Total" },
    { heading: "Client", render: (r) => r.clientName ?? "—" },
    { heading: "Category", render: (r) => r.category ?? "—" },
  ];
  if (type !== "expense") {
    cols.push(
      { heading: "Contract income", numeric: true, render: (r) => aud(r.amounts.contractIncome), total: (t) => aud(t.contractIncome) },
      { heading: "Work order income", numeric: true, render: (r) => aud(r.amounts.workOrderIncome), total: (t) => aud(t.workOrderIncome) },
      { heading: "Total income", numeric: true, render: (r) => <strong>{aud(r.amounts.totalIncome)}</strong>, total: (t) => aud(t.totalIncome) },
    );
  }
  if (type !== "income") {
    cols.push(
      { heading: "Cleaner labour", numeric: true, render: (r) => aud(r.amounts.cleanerLabour), total: (t) => aud(t.cleanerLabour) },
      { heading: "Supervisor labour", numeric: true, render: (r) => aud(r.amounts.supervisorLabour), total: (t) => aud(t.supervisorLabour) },
      { heading: "Items", numeric: true, render: (r) => aud(r.amounts.items), total: (t) => aud(t.items) },
      { heading: "Other", numeric: true, render: (r) => aud(r.amounts.other), total: (t) => aud(t.other) },
      { heading: "Total expenses", numeric: true, render: (r) => <strong>{aud(r.amounts.totalExpenses)}</strong>, total: (t) => aud(t.totalExpenses) },
    );
  }
  if (type === "profit") {
    cols.push(
      { heading: "Profit", numeric: true, render: (r) => <ProfitText value={r.amounts.profit} />, total: (t) => <ProfitText value={t.profit} /> },
      { heading: "Margin", numeric: true, render: (r) => margin(r.amounts.marginPercent), total: (t) => margin(t.marginPercent) },
    );
  }
  return cols;
}

const INCOME_COLUMNS: Column<IncomeLine>[] = [
  { heading: "Date", render: (l) => span(l.date, l.periodTo) },
  { heading: "Site", render: (l) => l.siteName },
  { heading: "Source", render: (l) => l.source },
  { heading: "Reference", render: (l) => l.reference ?? "" },
  { heading: "Details", render: (l) => <span className="text-grey-600">{l.description}</span> },
  { heading: "Amount", numeric: true, render: (l) => <strong>{aud(l.amount)}</strong> },
];

const EXPENSE_COLUMNS: Column<ExpenseLine>[] = [
  { heading: "Date", render: (l) => span(l.date, l.periodTo) },
  { heading: "Site", render: (l) => l.siteName },
  { heading: "Category", render: (l) => (l.basis === "ALLOCATED" ? `${l.category} (allocated)` : l.category) },
  { heading: "Paid to", render: (l) => l.payee ?? "" },
  {
    heading: "Details",
    render: (l) => (
      <span className="text-grey-600">
        {l.description}
        {l.quantity != null && (
          <span className="block text-xs text-grey-500">
            {l.quantity} {l.unit ?? ""}
            {l.unitCost != null && ` × ${aud(l.unitCost)}`}
          </span>
        )}
      </span>
    ),
  },
  { heading: "Amount", numeric: true, render: (l) => <strong>{aud(l.amount)}</strong> },
];

function margin(value: number | null | undefined) {
  return value == null ? "—" : `${value.toFixed(2)}%`;
}

function ProfitText({ value }: { value: number }) {
  return <strong className={value < 0 ? "text-error" : "text-status-active"}>{aud(value)}</strong>;
}

function Table<T>({ columns, rows, totals, empty, rowKey }: {
  columns: Column<T>[];
  rows: T[];
  totals?: ReportTotals;
  empty: string;
  rowKey: (row: T, index: number) => string;
}) {
  if (rows.length === 0) {
    return <p className="rounded-2xl bg-white py-10 text-center text-sm text-grey-500 shadow-sm">{empty}</p>;
  }
  return (
    <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
      <table className="w-full min-w-[760px] text-left text-sm">
        <thead className="border-b border-grey-200 bg-grey-50 text-xs uppercase text-grey-500">
          <tr>
            {columns.map((c) => (
              <th key={c.heading} className={cn("px-3 py-3", c.numeric && "text-right")}>{c.heading}</th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-grey-100">
          {rows.map((row, i) => (
            <tr key={rowKey(row, i)} className="hover:bg-grey-50">
              {columns.map((c) => (
                <td key={c.heading} className={cn("px-3 py-2.5 align-top", c.numeric && "whitespace-nowrap text-right")}>
                  {c.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
        {totals && (
          <tfoot className="border-t-2 border-grey-200 bg-grey-50 font-semibold">
            <tr>
              {columns.map((c) => (
                <td key={c.heading} className={cn("px-3 py-3", c.numeric && "whitespace-nowrap text-right")}>
                  {c.total ? c.total(totals) : ""}
                </td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}

function SummaryCard({ title, value, sub, tone }: { title: string; value: string; sub?: string; tone?: "good" | "bad" }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <p className="text-xs font-medium uppercase text-grey-500">{title}</p>
      <p className={cn("mt-1 text-2xl font-semibold text-ink", tone === "good" && "text-status-active", tone === "bad" && "text-error")}>
        {value}
      </p>
      {sub && <p className="mt-1 text-xs text-grey-500">{sub}</p>}
    </div>
  );
}

/** One report: totals, by-site table, the income/expense lines behind them, and Excel/PDF downloads. */
export function ReportView({ type, filters }: { type: ReportType; filters: ReportFilters | null }) {
  const report = useReport(type, filters);
  const [downloading, setDownloading] = useState<"xlsx" | "pdf" | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  async function download(format: "xlsx" | "pdf") {
    if (!filters) return;
    setDownloading(format);
    setDownloadError(null);
    try {
      setDownloadError(await downloadReport(type, format, filters));
    } catch (e) {
      setDownloadError(getErrorMessage(e));
    } finally {
      setDownloading(null);
    }
  }

  if (!filters) return null;
  if (report.isLoading) {
    return (
      <div className="flex justify-center rounded-2xl bg-white py-16 shadow-sm">
        <LoadingSpinner />
      </div>
    );
  }
  if (report.isError || !report.data) {
    return (
      <p role="alert" className="rounded-2xl bg-white p-6 text-sm text-error shadow-sm">
        {getErrorMessage(report.error)}
      </p>
    );
  }

  const data = report.data;
  const t = data.totals;
  const scopeText = data.filters.siteName ?? data.filters.scopeLabel;
  const button =
    "inline-flex h-9 items-center gap-1.5 rounded-lg border border-grey-300 bg-white px-3 text-sm font-medium text-ink hover:bg-grey-50 disabled:opacity-60";

  return (
    <div className={cn("flex flex-col gap-4", report.isFetching && "opacity-70 transition-opacity")}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-ink">{TITLES[type]}</h2>
          <p className="text-sm text-grey-500">
            {scopeText}
            {data.filters.clientName ? ` · ${data.filters.clientName}` : ""} · {span(data.filters.from, data.filters.to)}
          </p>
        </div>
        <div className="flex gap-2">
          <button type="button" className={button} onClick={() => void download("xlsx")} disabled={downloading !== null}>
            {downloading === "xlsx" ? <Download size={15} className="animate-pulse" /> : <FileSpreadsheet size={15} />}
            {downloading === "xlsx" ? "Preparing…" : "Excel"}
          </button>
          <button type="button" className={button} onClick={() => void download("pdf")} disabled={downloading !== null}>
            {downloading === "pdf" ? <Download size={15} className="animate-pulse" /> : <FileText size={15} />}
            {downloading === "pdf" ? "Preparing…" : "PDF"}
          </button>
        </div>
      </div>
      {downloadError && (
        <p role="alert" className="rounded-xl bg-error/10 px-3 py-2 text-sm text-error">{downloadError}</p>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {type !== "expense" && (
          <SummaryCard title="Income" value={aud(t.totalIncome)}
            sub={`Contracts ${aud(t.contractIncome)} · Work orders ${aud(t.workOrderIncome)}`} />
        )}
        {type !== "income" && (
          <SummaryCard title="Expenses" value={aud(t.totalExpenses)}
            sub={`Labour ${aud(t.cleanerLabour + t.supervisorLabour)} · Items ${aud(t.items)} · Other ${aud(t.other)}`} />
        )}
        {type === "profit" && (
          <>
            <SummaryCard title="Profit" value={aud(t.profit)} tone={t.profit < 0 ? "bad" : "good"} />
            <SummaryCard title="Profit margin" value={margin(t.marginPercent)} sub="Profit as a share of income" />
          </>
        )}
        {type === "income" && (
          <>
            <SummaryCard title="Contract income" value={aud(t.contractIncome)} />
            <SummaryCard title="Work order income" value={aud(t.workOrderIncome)} />
          </>
        )}
        {type === "expense" && (
          <>
            <SummaryCard title="Labour" value={aud(t.cleanerLabour + t.supervisorLabour)}
              sub={`Invoiced ${aud(t.invoicedLabour)} · Allocated, not invoiced yet ${aud(t.allocatedLabour)}`} />
            <SummaryCard title="Items and other" value={aud(t.items + t.other)}
              sub={`Items ${aud(t.items)} · Other ${aud(t.other)}`} />
          </>
        )}
      </div>

      {data.notes.length > 0 && (
        <div className="flex gap-2 rounded-xl border border-status-pending/30 bg-status-pending/10 px-3 py-2 text-sm text-ink">
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-status-pending" />
          <ul className="list-none">{data.notes.map((n) => <li key={n}>{n}</li>)}</ul>
        </div>
      )}

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold text-ink">By site</h3>
        <Table columns={siteColumns(type)} rows={data.sites} totals={t} empty="No income or expenses in this period."
          rowKey={(r) => r.siteId ?? "overhead"} />
      </section>
      {type !== "expense" && (
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-ink">Income details ({data.income.length})</h3>
          <Table columns={INCOME_COLUMNS} rows={data.income} empty="No income in this period."
            rowKey={(l, i) => `${l.siteId}-${l.date}-${l.reference}-${i}`} />
        </section>
      )}
      {type !== "income" && (
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-semibold text-ink">Expense details ({data.expenses.length})</h3>
          <Table columns={EXPENSE_COLUMNS} rows={data.expenses} empty="No expenses in this period."
            rowKey={(l, i) => `${l.siteId}-${l.date}-${l.category}-${i}`} />
        </section>
      )}
    </div>
  );
}

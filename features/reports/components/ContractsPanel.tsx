"use client";

import { useMemo, useState } from "react";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { SiteAmountsPanel } from "@/features/site-amounts/components/SiteAmountsPanel";
import { amountText } from "@/features/site-amounts/lib/amounts";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { useSiteContracts, type SiteContract } from "@/features/reports/hooks/useReports";
import { day } from "@/features/reports/lib/format";
import { cn } from "@/lib/utils/cn";

/** Client, cleaning and supervisor amounts per general site: what drives contract income and allocated labour in reports. */
export function ContractsPanel() {
  const contracts = useSiteContracts();
  const [query, setQuery] = useState("");
  const [openSite, setOpenSite] = useState<string | null>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (contracts.data ?? []).filter(
      (s) => s.category === "General site" && (!q || s.siteName.toLowerCase().includes(q) || (s.clientName ?? "").toLowerCase().includes(q)),
    );
  }, [contracts.data, query]);

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl bg-white p-4 shadow-sm">
        <p className="max-w-3xl text-sm text-grey-600">
          The same amounts as on each site&apos;s form and under Rates &amp; agreed hours. The client amount is the site&apos;s
          income; the cleaning and supervisor amounts are its labour until the invoices are approved. To change an amount,
          choose the date it starts from; to end a contract, set the client amount to 0. Work orders bring their own prices.
        </p>
        <input
          className="mt-3 h-9 w-full rounded-lg border border-grey-300 bg-white px-2.5 text-sm text-on-surface sm:w-72"
          placeholder="Search site or client…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          aria-label="Search sites"
        />
      </div>

      {contracts.isLoading ? (
        <div className="flex justify-center rounded-2xl bg-white py-12 shadow-sm"><LoadingSpinner /></div>
      ) : contracts.isError ? (
        <p role="alert" className="rounded-2xl bg-white p-6 text-sm text-error shadow-sm">{getErrorMessage(contracts.error)}</p>
      ) : rows.length === 0 ? (
        <p className="rounded-2xl bg-white py-12 text-center text-sm text-grey-500 shadow-sm">No sites match.</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-grey-200 bg-grey-50 text-xs uppercase text-grey-500">
              <tr>
                <th className="px-4 py-3">Site</th>
                <th className="px-4 py-3">Client</th>
                <th className="px-4 py-3">Client amount</th>
                <th className="px-4 py-3 text-right">Amounts</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-grey-100">
              {rows.map((s) => (
                <SiteRow key={s.siteId} site={s} open={openSite === s.siteId}
                  onToggle={() => setOpenSite(openSite === s.siteId ? null : s.siteId)} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function SiteRow({ site, open, onToggle }: { site: SiteContract; open: boolean; onToggle: () => void }) {
  return (
    <>
      <tr className={cn("cursor-pointer hover:bg-grey-50", open && "bg-grey-50")} onClick={onToggle}>
        <td className="px-4 py-3 font-medium text-ink">{site.siteName}</td>
        <td className="px-4 py-3">{site.clientName ?? "—"}</td>
        <td className="px-4 py-3">
          {site.current ? (
            <>
              {site.current.amount === 0 ? "Contract ended" : amountText({ type: site.current.period, amount: site.current.amount })}
              <span className="block text-xs text-grey-500">since {day(site.current.effectiveFrom)}</span>
            </>
          ) : site.rates.length > 0 ? (
            <span className="text-grey-500">Starts {day(site.rates[site.rates.length - 1]!.effectiveFrom)}</span>
          ) : (
            <span className="text-status-pending">Not set</span>
          )}
        </td>
        <td className="px-4 py-3 text-right">
          <button type="button" className="text-primary hover:underline" aria-expanded={open}
            onClick={(e) => { e.stopPropagation(); onToggle(); }}>
            {open ? "Close" : "View / edit"}
          </button>
        </td>
      </tr>
      {open && (
        <tr>
          <td colSpan={4} className="bg-grey-50 p-4">
            <SiteAmountsPanel siteId={site.siteId} />
          </td>
        </tr>
      )}
    </>
  );
}

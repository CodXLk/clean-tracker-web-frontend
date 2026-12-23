"use client";

import { useMemo } from "react";
import { DateInput } from "@/components/shared/DateInput";
import { SiteFilterSelect } from "@/components/admin/SiteFilterSelect";
import { SITE_TYPE_LABELS, SITE_TYPE_VALUES } from "@/features/user-management/schemas/site.schema";
import type { ReportFilters, ReportScope, SiteContract } from "@/features/reports/hooks/useReports";
import { DATE_PRESETS } from "@/features/reports/lib/format";
import { cn } from "@/lib/utils/cn";

const field = "h-10 w-full rounded-lg border border-grey-300 bg-white px-2.5 text-sm text-on-surface";

const SCOPES: { value: ReportScope; label: string }[] = [
  { value: "ALL_SITES", label: "All sites" },
  { value: "GENERAL_SITES", label: "All general sites" },
  { value: "WORK_ORDER_SITES", label: "All work order sites" },
  { value: "SITE", label: "One site" },
];

/** A message when the filters can't run a report yet, else null. */
export function filtersProblem(f: ReportFilters): string | null {
  if (!f.from || !f.to) return "Choose a start date and an end date.";
  if (f.to < f.from) return "The end date can't be before the start date.";
  const days = (Date.parse(f.to) - Date.parse(f.from)) / 86_400_000 + 1;
  if (days > 1096) return "A report can cover up to three years. Choose a shorter date range.";
  if (f.scope === "SITE" && !f.siteId) return "Choose the site.";
  return null;
}

/** Date range, quick periods, which sites, and optional client / site-type narrowing. */
export function ReportFiltersBar({ value, onChange, sites, sitesLoading }: {
  value: ReportFilters;
  onChange: (next: ReportFilters) => void;
  sites: SiteContract[];
  sitesLoading: boolean;
}) {
  const set = (patch: Partial<ReportFilters>) => onChange({ ...value, ...patch });

  const siteOptions = useMemo(
    () =>
      sites
        .filter((s) => !value.clientId || s.clientId === value.clientId)
        .map((s) => ({ id: s.siteId, name: `${s.siteName}${s.clientName ? ` · ${s.clientName}` : ""}` }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [sites, value.clientId],
  );
  const clientOptions = useMemo(() => {
    const byId = new Map<string, string>();
    for (const s of sites) if (s.clientId && s.clientName) byId.set(s.clientId, s.clientName);
    return [...byId.entries()].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [sites]);
  const activePreset = DATE_PRESETS.find((p) => {
    const r = p.range();
    return r.from === value.from && r.to === value.to;
  })?.id;

  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="mb-3 flex flex-wrap gap-2" aria-label="Quick periods">
        {DATE_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => set(p.range())}
            className={cn(
              "rounded-full border px-3 py-1 text-xs font-medium transition-colors",
              activePreset === p.id ? "border-primary bg-primary text-white" : "border-grey-300 text-grey-700 hover:bg-grey-50",
            )}
          >
            {p.label}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
        <label className="flex flex-col gap-1 text-xs font-medium text-grey-600">
          Start date
          <DateInput aria-label="Start date" value={value.from} onValueChange={(from) => set({ from })} className={field} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-grey-600">
          End date
          <DateInput aria-label="End date" value={value.to} onValueChange={(to) => set({ to })} className={field} />
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-grey-600">
          Sites
          <select
            className={field}
            value={value.scope}
            onChange={(e) => set({ scope: e.target.value as ReportScope, siteId: undefined })}
          >
            {SCOPES.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </label>
        {value.scope === "SITE" ? (
          <div className="flex flex-col gap-1 text-xs font-medium text-grey-600 lg:col-span-1">
            Site
            <SiteFilterSelect
              variant="field"
              sites={siteOptions}
              value={value.siteId ?? ""}
              onChange={(siteId) => set({ siteId: siteId || undefined })}
              loading={sitesLoading}
              ariaLabel="Site"
              placeholder="Choose a site…"
              searchPlaceholder="Search sites…"
            />
          </div>
        ) : null}
        <label className="flex flex-col gap-1 text-xs font-medium text-grey-600">
          Client
          <select
            className={field}
            value={value.clientId ?? ""}
            onChange={(e) => set({ clientId: e.target.value || undefined, siteId: undefined })}
          >
            <option value="">All clients</option>
            {clientOptions.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-grey-600">
          Site type
          <select
            className={field}
            value={value.siteType ?? ""}
            onChange={(e) => set({ siteType: e.target.value || undefined })}
          >
            <option value="">All site types</option>
            {SITE_TYPE_VALUES.map((t) => (
              <option key={t} value={t}>{SITE_TYPE_LABELS[t]}</option>
            ))}
          </select>
        </label>
      </div>
      <p className="mt-3 text-xs text-grey-500">
        Amounts are in Australian dollars, excluding GST. Costs not tied to a site (company overhead) appear only in an
        all-sites report without a client or site-type filter.
      </p>
    </div>
  );
}

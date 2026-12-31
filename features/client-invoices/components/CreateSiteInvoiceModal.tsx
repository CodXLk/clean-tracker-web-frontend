"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, Send } from "lucide-react";
import { DateInput } from "@/components/shared/DateInput";
import { Modal } from "@/components/shared/Modal";
import { SiteAmountsPanel } from "@/features/site-amounts/components/SiteAmountsPanel";
import { SearchableSelect } from "@/features/user-management/components/SearchableSelect";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { Notice } from "@/features/work-orders/components/WorkOrderBillingModal";
import { formatAud } from "@/features/work-orders/lib/billing";
import { useCreateClientInvoice, useGenerateInvoice, useInvoiceSites } from "@/features/client-invoices/hooks/useClientInvoices";
import { byMonth, daysText, lineInputs, monthEnd, monthOptions, siteRateText, suggestedPeriod } from "@/features/client-invoices/lib/clientInvoices";
import type { ClientInvoice, GeneratedInvoice, InvoiceSite } from "@/features/client-invoices/schemas/clientInvoice.schema";
import { formatDate, todayISODate } from "@/lib/utils/format";
import { InvoiceLines } from "./InvoiceLines";

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60";
const outlineButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-grey-300 px-4 py-2.5 text-sm font-medium text-on-surface transition-colors hover:bg-grey-100 disabled:opacity-60";
const field = "h-11 w-full rounded-xl border border-grey-300 bg-white px-3 text-sm text-on-surface outline-none focus:border-primary";

interface CreateSiteInvoiceModalProps {
  onClose: () => void;
  /** Continues with the email and PDF. */
  onSend: (invoice: ClientInvoice) => void;
}

/** Choose a site and period, check the hours or amounts, then save. Management only. */
export function CreateSiteInvoiceModal({ onClose, onSend }: CreateSiteInvoiceModalProps) {
  const sites = useInvoiceSites();
  const generate = useGenerateInvoice();
  const create = useCreateClientInvoice();
  const [siteId, setSiteId] = useState("");
  const [period, setPeriod] = useState<{ from: string; to: string } | null>(null);
  const [draft, setDraft] = useState<GeneratedInvoice | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const saved = create.data?.invoice;
  const site = sites.data?.find((s) => s.siteId === siteId);
  const range = period ?? (site ? suggestedPeriod(site, todayISODate()) : null);
  const busy = generate.isPending || create.isPending;
  const close = () => {
    if (!busy) onClose();
  };

  function next() {
    if (!site || !range) return setProblem("Select a site.");
    if (!range.from || !range.to) return setProblem("Choose the first and last day.");
    if (range.to < range.from) return setProblem(byMonth(site.period) ? "The last month is before the first month." : "The last day is before the first day.");
    setProblem(null);
    create.reset();
    generate.mutate(
      { siteId: site.siteId, ...range },
      {
        onSuccess: (g) => {
          if (g.lines.length === 0) {
            setProblem("There is nothing to charge for these dates: the site has no client amount or isn't running then.");
            return;
          }
          setValues({});
          setDraft(g);
        },
      },
    );
  }

  function change(dateFrom: string, value: string) {
    setProblem(null);
    setValues((prev) => ({ ...prev, [dateFrom]: value }));
  }

  function save() {
    if (!draft) return;
    const { input, problem: invalid } = lineInputs(draft.lines, values);
    setProblem(invalid);
    if (!invalid) create.mutate({ siteId: draft.siteId, from: draft.from, to: draft.to, version: draft.version, lines: input });
  }

  const error = problem ?? (create.isError ? getErrorMessage(create.error) : generate.isError ? getErrorMessage(generate.error) : null);
  const errorText = error && <p role="alert" className="text-sm font-medium text-error">{error}</p>;

  return (
    <Modal
      open
      onClose={close}
      title={saved ? "Invoice saved" : "Create site invoice"}
      description={saved ? undefined : draft ? `${draft.siteName} · ${daysText(draft.from, draft.to)}` : "Step 1 of 2: site and period"}
      maxWidthClassName={saved ? "max-w-md" : "max-w-2xl"}
    >
      {saved ? (
        <div className="flex flex-col items-center gap-4 py-2 text-center">
          <CheckCircle2 size={44} aria-hidden="true" className="text-success" />
          <div role="status">
            <p className="text-base font-semibold text-on-surface">Invoice {saved.number} for {saved.siteName}</p>
            <p className="mt-1 text-sm text-body-2">{formatAud(saved.total)} including GST. It has not been sent yet.</p>
          </div>
          <div className="mt-2 flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-center">
            <button type="button" onClick={onClose} className={outlineButton}>Send later</button>
            <button type="button" onClick={() => onSend(saved)} className={primaryButton}>
              <Send size={15} aria-hidden="true" /> Preview and send
            </button>
          </div>
        </div>
      ) : draft ? (
        <div className="flex flex-col gap-4">
          {draft.warnings.length > 0 && (
            <Notice><ul className="flex flex-col gap-1">{draft.warnings.map((w) => <li key={w}>{w}</li>)}</ul></Notice>
          )}
          <p className="text-sm text-body-2">
            Check the {draft.lines.some((l) => l.period === "HOURLY") ? "hours" : "amounts"}{" "}
            and change any that are different. Lines at 0 aren&apos;t shown on the invoice.
          </p>
          <InvoiceLines lines={draft.lines} values={values} onChange={change} />
          {errorText}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
            <button type="button" disabled={busy} onClick={() => { setDraft(null); setProblem(null); create.reset(); }} className={outlineButton}>
              <ArrowLeft size={15} aria-hidden="true" /> Back
            </button>
            <button type="button" disabled={busy} onClick={save} className={primaryButton}>
              {create.isPending ? "Saving…" : "Confirm and save"}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <SearchableSelect
            label="Site"
            required
            loading={sites.isLoading}
            error={sites.isError ? getErrorMessage(sites.error) : undefined}
            options={(sites.data ?? []).map((s) => ({ value: s.siteId, label: s.siteName, sublabel: siteRateText(s) ?? "No client amount yet" }))}
            value={siteId || null}
            onChange={(id) => {
              setSiteId(id);
              setPeriod(null);
              setProblem(null);
              generate.reset();
            }}
            placeholder="Select a site"
            emptyMessage="No sites found."
          />
          {site && !site.period ? (
            <>
              <Notice>Set what the client pays for {site.siteName} first. You can then create its invoice here.</Notice>
              <SiteAmountsPanel key={site.siteId} siteId={site.siteId} />
            </>
          ) : site && range ? (
            <>
              <p className="text-sm text-body-2">
                {site.clientName} pays {siteRateText(site) ?? "nothing now (the contract ended)"}.{" "}
                {site.invoicedTo ? `Already invoiced up to ${formatDate(site.invoicedTo)}.` : "Not invoiced yet."}
              </p>
              <PeriodFields site={site} range={range} onChange={setPeriod} />
            </>
          ) : null}
          {errorText}
          <div className="flex justify-end gap-3">
            <button type="button" onClick={close} className={outlineButton}>Cancel</button>
            <button type="button" onClick={next} disabled={busy || !site?.period} className={primaryButton}>
              {generate.isPending ? "Working it out…" : "Next: check the amounts"} <ArrowRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}

function PeriodFields({ site, range, onChange }: {
  site: InvoiceSite; range: { from: string; to: string }; onChange: (range: { from: string; to: string }) => void;
}) {
  if (byMonth(site.period)) {
    const months = monthOptions(todayISODate());
    const select = (label: string, value: string, set: (month: string) => void) => (
      <label className="flex flex-col gap-1.5 text-sm font-medium text-on-surface">
        {label}
        <select value={value} onChange={(e) => set(e.target.value)} className={field}>
          {!months.some((m) => m.value === value) && <option value={value}>{value}</option>}
          {months.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
        </select>
      </label>
    );
    return (
      <div className="grid gap-4 sm:grid-cols-2">
        {select("First month", range.from.slice(0, 7), (m) => onChange({ from: `${m}-01`, to: range.to < `${m}-01` ? monthEnd(m) : range.to }))}
        {select("Last month", range.to.slice(0, 7), (m) => onChange({ from: range.from, to: monthEnd(m) }))}
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5 text-sm font-medium text-on-surface">
          First day
          <DateInput value={range.from} onChange={(e) => onChange({ ...range, from: e.target.value })} className={field} />
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-medium text-on-surface">
          Last day
          <DateInput value={range.to} onChange={(e) => onChange({ ...range, to: e.target.value })} className={field} />
        </label>
      </div>
      <p className="text-xs text-grey-600">
        {site.period === "WEEKLY"
          ? "Weeks are counted from the first day. A last week with fewer than 7 days is charged by its days."
          : "For one day, choose the same first and last day."}
      </p>
    </div>
  );
}

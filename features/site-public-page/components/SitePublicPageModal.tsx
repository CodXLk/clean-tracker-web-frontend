"use client";

import { useRef, useState } from "react";
import { AlertTriangle, Check, Copy, Download, ExternalLink, FileText, FlaskConical, Pencil, Printer, Trash2, Upload, X } from "lucide-react";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { Modal } from "@/components/shared/Modal";
import {
  useAddSafetySheet,
  useDeleteSafetySheet,
  useRenameSafetySheet,
  useSetSitePageEnabled,
  useSitePublicPage,
} from "@/features/site-public-page/hooks/useSitePublicPage";
import {
  MAX_SHEET_BYTES,
  fileSize,
  isLocalAddress,
  type ManagedSitePage,
  type SafetySheet,
} from "@/features/site-public-page/schemas/sitePublicPage.schema";
import { ConfirmDialog } from "@/features/user-management/components/ConfirmDialog";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { ENDPOINTS } from "@/lib/api/endpoints";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";

const outlineButton =
  "inline-flex items-center justify-center gap-2 rounded-xl border border-grey-300 px-3.5 py-2.5 text-sm font-medium text-on-surface transition-colors hover:bg-grey-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-60";
const iconButton =
  "flex size-9 shrink-0 items-center justify-center rounded-lg text-grey-600 transition-colors hover:bg-grey-100 hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50";

/** A site's QR code, the public page it opens, and the safety data sheets on that page. Management only. */
export function SitePublicPageModal({ siteId, siteName, onClose }: { siteId: string; siteName: string; onClose: () => void }) {
  const query = useSitePublicPage(siteId);
  return (
    <Modal open onClose={onClose} title="QR code & public page" description={siteName} maxWidthClassName="max-w-3xl">
      {query.data ? (
        <div className="flex flex-col gap-7">
          <Sharing siteId={siteId} data={query.data} />
          <Sheets siteId={siteId} sheets={query.data.page.safetySheets} />
          <Cleaners data={query.data} />
          <Certificates data={query.data} />
        </div>
      ) : query.isError ? (
        <p role="alert" className="text-sm font-medium text-error">{getErrorMessage(query.error)}</p>
      ) : (
        <div className="flex justify-center py-16"><LoadingSpinner /></div>
      )}
    </Modal>
  );
}

function Sharing({ siteId, data }: { siteId: string; data: ManagedSitePage }) {
  const setEnabled = useSetSitePageEnabled(siteId);
  const [copied, setCopied] = useState<"done" | "failed" | null>(null);
  const qr = `/api${ENDPOINTS.sites.publicPageQr(siteId)}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(data.url);
      setCopied("done");
    } catch {
      setCopied("failed");
    }
    setTimeout(() => setCopied(null), 2500);
  }

  return (
    <div className="grid gap-6 sm:grid-cols-[220px_1fr]">
      <div className="flex flex-col items-center gap-2">
        <div className="rounded-2xl bg-gradient-to-br from-primary via-primary to-[#0B585A] p-1.5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="QR code of this site's public page" width={208} height={208} className="size-52 rounded-xl bg-white" />
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <div>
          <p className="text-sm font-medium text-on-surface">Page address</p>
          <p className="mt-1 break-all rounded-xl bg-grey-100 px-3.5 py-2.5 text-sm text-on-surface">{data.url}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <button type="button" onClick={() => void copy()} className={outlineButton}>
              {copied === "done" ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
              <span aria-live="polite">{copied === "done" ? "Copied" : copied === "failed" ? "Select and copy it above" : "Copy link"}</span>
            </button>
            {data.enabled && (
              <a href={data.url} target="_blank" rel="noopener" className={outlineButton}>
                <ExternalLink size={15} aria-hidden="true" /> Open page
              </a>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={qr} download className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
            <Download size={15} aria-hidden="true" /> Download QR code
          </a>
          <a href={`/api${ENDPOINTS.sites.publicPagePoster(siteId)}`} download className={outlineButton}>
            <Printer size={15} aria-hidden="true" /> Download A4 poster
          </a>
        </div>
        {isLocalAddress(data.url) && (
          <p className="flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-3 text-sm text-amber-900">
            <AlertTriangle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
            This is a test address that only opens on this computer or network. Don&apos;t print this code: download it from the live website instead.
          </p>
        )}
        <div className="flex items-start justify-between gap-4 border-t border-line pt-4">
          <div>
            <p id="page-on" className="text-sm font-medium text-on-surface">Public page {data.enabled ? "is on" : "is off"}</p>
            <p className="text-xs text-grey-600">
              {data.enabled
                ? "Anyone with the QR code or link can see it, without signing in."
                : "Scanning the code shows that the page isn't available. The code stays the same when you turn it on again."}
            </p>
            {setEnabled.isError && <p role="alert" className="mt-1 text-xs font-medium text-error">{getErrorMessage(setEnabled.error)}</p>}
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={data.enabled}
            aria-labelledby="page-on"
            disabled={setEnabled.isPending}
            onClick={() => setEnabled.mutate(!data.enabled)}
            className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 disabled:opacity-60",
              data.enabled ? "bg-primary" : "bg-grey-300")}
          >
            <span className={cn("absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform", data.enabled && "translate-x-5")} />
          </button>
        </div>
      </div>
    </div>
  );
}

function Sheets({ siteId, sheets }: { siteId: string; sheets: SafetySheet[] }) {
  const add = useAddSafetySheet(siteId);
  const remove = useDeleteSafetySheet(siteId);
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<string | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [removing, setRemoving] = useState<SafetySheet | null>(null);

  async function upload(files: File[]) {
    const failed: string[] = [];
    for (const [i, file] of files.entries()) {
      setProgress(files.length > 1 ? `Uploading ${i + 1} of ${files.length}…` : "Uploading…");
      if (file.type !== "application/pdf") failed.push(`${file.name}: only PDF files can be added.`);
      else if (file.size > MAX_SHEET_BYTES) failed.push(`${file.name}: the file is larger than 20 MB.`);
      else {
        try {
          await add.mutateAsync(file);
        } catch (error) {
          failed.push(`${file.name}: ${getErrorMessage(error)}`);
        }
      }
    }
    setProblems(failed);
    setProgress(null);
  }

  return (
    <section aria-labelledby="sds-heading">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 id="sds-heading" className="text-sm font-semibold text-on-surface">Safety data sheets (SDS)</h3>
          <p className="text-xs text-grey-600">One PDF for each chemical used at this site. Visitors can view and download them.</p>
        </div>
        <button type="button" disabled={progress !== null} onClick={() => input.current?.click()} className={outlineButton}>
          <Upload size={15} aria-hidden="true" /> {progress ?? "Add PDFs"}
        </button>
        <input
          ref={input}
          type="file"
          accept="application/pdf"
          multiple
          className="hidden"
          aria-label="Safety data sheets"
          onChange={(e) => {
            const files = Array.from(e.target.files ?? []);
            e.currentTarget.value = "";
            if (files.length > 0) void upload(files);
          }}
        />
      </div>
      {problems.length > 0 && (
        <ul role="alert" className="mb-3 rounded-lg bg-error/10 px-3 py-2 text-sm font-medium text-error">
          {problems.map((p) => <li key={p}>{p}</li>)}
        </ul>
      )}
      {sheets.length === 0 ? (
        <p className="rounded-xl border border-dashed border-grey-300 px-4 py-7 text-center text-sm text-body-2">No safety data sheets yet.</p>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line">
          {sheets.map((s) => <SheetRow key={s.id} siteId={siteId} sheet={s} onRemove={() => setRemoving(s)} />)}
        </ul>
      )}
      <ConfirmDialog
        open={!!removing}
        title="Remove safety data sheet"
        description={`Remove the sheet for "${removing?.chemicalName}" from this site? Visitors will no longer see it.`}
        confirmLabel="Remove"
        isPending={remove.isPending}
        error={remove.isError ? getErrorMessage(remove.error) : undefined}
        onConfirm={() => removing && remove.mutate(removing.id, { onSuccess: () => setRemoving(null) })}
        onClose={() => {
          setRemoving(null);
          remove.reset();
        }}
      />
    </section>
  );
}

function SheetRow({ siteId, sheet, onRemove }: { siteId: string; sheet: SafetySheet; onRemove: () => void }) {
  const rename = useRenameSafetySheet(siteId);
  const [name, setName] = useState<string | null>(null);
  const file = `/api${ENDPOINTS.sites.safetySheet(siteId, sheet.id)}`;

  if (name !== null) {
    return (
      <li className="p-3">
        <form
          className="flex items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) rename.mutate({ id: sheet.id, chemicalName: name.trim() }, { onSuccess: () => setName(null) });
          }}
        >
          <input
            autoFocus
            aria-label="Chemical name"
            value={name}
            maxLength={150}
            onChange={(e) => setName(e.target.value)}
            className="h-10 min-w-0 flex-1 rounded-lg border border-grey-300 px-3 text-sm text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          <button type="submit" aria-label="Save name" disabled={!name.trim() || rename.isPending} className={iconButton}><Check size={17} aria-hidden="true" /></button>
          <button type="button" aria-label="Cancel" onClick={() => setName(null)} className={iconButton}><X size={17} aria-hidden="true" /></button>
        </form>
        {rename.isError && <p role="alert" className="mt-1.5 text-xs font-medium text-error">{getErrorMessage(rename.error)}</p>}
      </li>
    );
  }
  return (
    <li className="flex items-center gap-3 p-3">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#0B585A]/10 text-[#0B585A]"><FlaskConical size={18} aria-hidden="true" /></span>
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-medium text-on-surface">{sheet.chemicalName}</p>
        <p className="text-xs text-grey-600">{fileSize(sheet.sizeBytes)} · added {formatDate(sheet.uploadedAt)}</p>
      </div>
      <div className="flex shrink-0">
        <a href={`${file}?view=1`} target="_blank" rel="noopener" aria-label={`View ${sheet.chemicalName}`} title="View" className={iconButton}><FileText size={16} aria-hidden="true" /></a>
        <button type="button" aria-label={`Rename ${sheet.chemicalName}`} title="Rename" onClick={() => setName(sheet.chemicalName)} className={iconButton}><Pencil size={16} aria-hidden="true" /></button>
        <button type="button" aria-label={`Remove ${sheet.chemicalName}`} title="Remove" onClick={onRemove} className={cn(iconButton, "hover:text-error")}><Trash2 size={16} aria-hidden="true" /></button>
      </div>
    </li>
  );
}

function Certificates({ data }: { data: ManagedSitePage }) {
  const { certificates } = data.page;
  if (data.page.cleaners.length === 0) return null;
  return (
    <section aria-labelledby="shown-certificates" className="-mt-3 rounded-xl bg-grey-50 px-4 py-3.5">
      <h3 id="shown-certificates" className="text-sm font-semibold text-on-surface">Completed checks shown on the page</h3>
      {certificates.length === 0 ? (
        <p className="mt-1 text-sm text-body-2">None yet.</p>
      ) : (
        <ul className="mt-2 flex flex-wrap gap-2">
          {certificates.map((name) => (
            <li key={name} className="inline-flex items-center gap-1.5 rounded-full bg-success/10 px-3 py-1 text-xs font-medium text-on-surface">
              <Check size={13} strokeWidth={3} aria-hidden="true" className="text-success" /> {name}
            </li>
          ))}
        </ul>
      )}
      {data.missingCertificates.length > 0 && (
        <div className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 px-3.5 py-3 text-sm text-amber-900">
          <AlertTriangle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
          <div>
            <p className="font-medium">Not shown to visitors, because these cleaners have no verified, current copy:</p>
            <ul className="mt-1">
              {data.missingCertificates.map((m) => <li key={m.name}>{m.name}: {m.cleaners.join(", ")}</li>)}
            </ul>
          </div>
        </div>
      )}
    </section>
  );
}

function Cleaners({ data }: { data: ManagedSitePage }) {
  const { cleaners } = data.page;
  const noPhoto = cleaners.filter((c) => !c.hasPhoto).map((c) => `${c.firstName} ${c.lastName}`.trim());
  return (
    <section aria-labelledby="shown-cleaners" className="rounded-xl bg-grey-50 px-4 py-3.5">
      <h3 id="shown-cleaners" className="text-sm font-semibold text-on-surface">Cleaners shown on the page</h3>
      <p className="mt-1 text-sm text-body-2">
        {cleaners.length === 0
          ? "None yet. Cleaners appear by themselves once they are assigned to this site and have accepted."
          : cleaners.map((c) => `${c.firstName} ${c.lastName}`.trim()).join(", ")}
      </p>
      {noPhoto.length > 0 && (
        <p className="mt-1.5 text-xs text-grey-600">
          Without a profile photo, so their initials are shown: {noPhoto.join(", ")}. Add photos in Users.
        </p>
      )}
    </section>
  );
}

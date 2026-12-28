"use client";

import { useState } from "react";
import { Check, Handshake, Loader2, Plus } from "lucide-react";
import { SupportRequestModal } from "@/features/support/components/SupportRequestModal";
import { SupportStatusPill, TemporaryBadge, supportDates } from "@/features/support/components/supportUi";
import { useAnswerSupport, useCancelSupport, useMySupport, useSupportInvites } from "@/features/support/hooks/useSupport";
import { supportPlace, type SupportInvite, type SupportRequest } from "@/features/support/schemas/support.schema";
import { ConfirmDialog } from "@/features/user-management/components/ConfirmDialog";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";

const RECENT = 3;
type Confirm = { kind: "decline" | "withdraw"; invite: SupportInvite } | { kind: "cancel"; request: SupportRequest };

/** A cleaner's support: requests for my help first, then where I'm helping, then what I asked for. */
export function SupportStaffSection() {
  const [asking, setAsking] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [error, setError] = useState<string | null>(null);
  const invites = useSupportInvites();
  const mine = useMySupport();
  const answer = useAnswerSupport();
  const cancel = useCancelSupport();

  const waiting = (invites.data ?? []).filter((i) => i.status === "PENDING");
  const helping = (invites.data ?? []).filter((i) => i.status === "ACCEPTED");
  const requests = mine.data ?? [];
  const shown = showAll ? requests : requests.slice(0, RECENT);

  async function accept(id: string) {
    setError(null);
    try {
      await answer.mutateAsync({ id, accept: true });
    } catch (e) {
      setError(getErrorMessage(e));
    }
  }

  async function runConfirmed() {
    if (!confirm) return;
    setError(null);
    try {
      if (confirm.kind === "cancel") await cancel.mutateAsync(confirm.request.id);
      else await answer.mutateAsync({ id: confirm.invite.id, accept: false });
    } catch (e) {
      setError(getErrorMessage(e));
    }
    setConfirm(null);
  }

  return (
    <section aria-labelledby="support-heading" className="rounded-2xl bg-surface p-5 shadow-sm">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Handshake size={18} className="text-ink" aria-hidden />
          <h2 id="support-heading" className="text-sm font-semibold text-on-surface">Support</h2>
        </div>
        <button type="button" onClick={() => setAsking(true)}
          className="inline-flex min-h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-xs font-semibold text-white hover:opacity-90">
          <Plus size={14} aria-hidden /> Request support
        </button>
      </div>

      {error && <p role="alert" className="mb-3 rounded-lg bg-error/10 px-3 py-2 text-sm text-error">{error}</p>}

      {waiting.length > 0 && (
        <div className="mb-4">
          <h3 className="mb-2 text-xs font-semibold text-grey-600">Can you help?</h3>
          <ul className="flex flex-col gap-2">
            {waiting.map((i) => (
              <li key={i.id} className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
                <p className="break-words text-sm font-semibold text-on-surface">{supportPlace(i)}</p>
                <p className="text-xs text-grey-700">{i.requesterName ?? "A colleague"} needs support · {supportDates(i.startDate, i.endDate)}</p>
                <p className="mt-1 break-words text-sm text-on-surface">{i.reason}</p>
                <div className="mt-3 flex gap-2">
                  <button type="button" disabled={answer.isPending} onClick={() => accept(i.id)}
                    className="inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50 sm:flex-none">
                    {answer.isPending ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} aria-hidden />} Accept
                  </button>
                  <button type="button" disabled={answer.isPending} onClick={() => setConfirm({ kind: "decline", invite: i })}
                    className="min-h-10 flex-1 rounded-full border border-grey-300 bg-white px-4 text-sm font-medium text-on-surface hover:bg-grey-50 disabled:opacity-50 sm:flex-none">
                    Decline
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {helping.length > 0 && (
        <div className="mb-4">
          <h3 className="mb-2 text-xs font-semibold text-grey-600">You&apos;re helping at</h3>
          <ul className="flex flex-col gap-2">
            {helping.map((i) => (
              <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-violet-200 bg-violet-50/50 px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-1.5 text-sm font-medium text-on-surface">
                    <span className="min-w-0 break-words">{supportPlace(i)}</span> <TemporaryBadge />
                  </p>
                  <p className="text-xs text-grey-600">{supportDates(i.startDate, i.endDate)} · for {i.requesterName ?? "a colleague"}</p>
                </div>
                <button type="button" onClick={() => setConfirm({ kind: "withdraw", invite: i })}
                  className="min-h-9 rounded-full px-2 text-xs font-medium text-grey-600 underline-offset-2 hover:underline">
                  I can&apos;t make it
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {requests.length === 0 ? (
        waiting.length + helping.length === 0 && (
          <p className="text-sm text-grey-500">
            {mine.isLoading ? "Loading…" : mine.isError ? getErrorMessage(mine.error) : "Need an extra pair of hands? Ask other cleaners to help at one of your sites."}
          </p>
        )
      ) : (
        <>
          <h3 className="mb-2 text-xs font-semibold text-grey-600">Your requests</h3>
          <ul className="flex flex-col gap-2">
            {shown.map((r) => (
              <li key={r.id} className="rounded-xl border border-grey-200 p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="break-words text-sm font-medium text-on-surface">{supportPlace(r)}</p>
                    <p className="text-xs text-grey-600">{supportDates(r.startDate, r.endDate)}</p>
                  </div>
                  <SupportStatusPill status={r.status} />
                </div>
                <p className="mt-1 break-words text-xs text-grey-600">{r.reason}</p>
                <ul className="mt-2 flex flex-col gap-1">
                  {r.cleaners.map((c) => (
                    <li key={c.id} className="flex flex-wrap items-center gap-2 text-xs text-on-surface">
                      <span className="min-w-0 break-words">{c.name}</span>
                      <SupportStatusPill status={c.status} />
                      {c.note && <span className="min-w-0 break-words text-grey-500">{c.note}</span>}
                    </li>
                  ))}
                </ul>
                {r.canCancel && (
                  <button type="button" onClick={() => setConfirm({ kind: "cancel", request: r })}
                    className="mt-2 min-h-9 rounded-full border border-grey-300 px-3 text-xs font-medium text-grey-700 hover:bg-grey-50">
                    Cancel request
                  </button>
                )}
              </li>
            ))}
          </ul>
          {requests.length > RECENT && (
            <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-2 min-h-9 text-xs font-semibold text-primary hover:underline">
              {showAll ? "Show fewer" : `Show all ${requests.length}`}
            </button>
          )}
        </>
      )}

      {asking && <SupportRequestModal onClose={() => setAsking(false)} />}
      <ConfirmDialog
        open={confirm !== null}
        title={confirm?.kind === "cancel" ? "Cancel this support?" : confirm?.kind === "withdraw" ? "Can't make it?" : "Decline this request?"}
        description={confirm?.kind === "cancel"
          ? "Everyone you asked is told and loses access to the site. Hours already worked are kept."
          : confirm?.kind === "withdraw"
            ? "You'll lose access to this site and your colleague is told. Hours you already worked are kept."
            : "Your colleague is told, so they can ask someone else."}
        confirmLabel={confirm?.kind === "cancel" ? "Cancel support" : confirm?.kind === "withdraw" ? "Drop out" : "Decline"}
        isPending={answer.isPending || cancel.isPending}
        onConfirm={runConfirmed}
        onClose={() => setConfirm(null)}
      />
    </section>
  );
}

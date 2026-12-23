"use client";

import { Star } from "lucide-react";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { Modal } from "@/components/shared/Modal";
import { ProgressBar } from "@/components/shared/ProgressBar";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { trendText, useMyRating, type CleanerRating, type RatingRule } from "@/features/ratings/hooks/useRatings";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";

const barColor = (score: number) => (score >= 80 ? "bg-success" : score >= 50 ? "bg-status-pending" : "bg-error");

/** A rating, what each part scored and the rule behind it, so the number can always be explained. */
export function RatingDetails({ rating, rules }: { rating: CleanerRating; rules: RatingRule[] }) {
  const trend = trendText(rating);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4 rounded-2xl bg-primary/5 p-4">
        <Star size={32} className="shrink-0 text-[#ED5F25]" aria-hidden="true" />
        <div>
          <p className="text-3xl font-bold leading-none text-ink">
            {rating.score == null ? "–" : rating.score.toFixed(1)}
            <span className="text-base font-medium text-grey-500"> / 10</span>
          </p>
          <p className="mt-1 text-sm font-medium text-on-surface">{rating.label}{trend ? ` · ${trend}` : ""}</p>
          <p className="text-xs text-grey-600">
            {rating.score == null
              ? `A rating needs at least ${rating.minimumShifts} shifts in the last 90 days. So far: ${rating.shifts}.`
              : `From ${rating.shifts} shift${rating.shifts === 1 ? "" : "s"} worked between ${formatDate(rating.from!)} and ${formatDate(rating.to!)}. Updated every night.`}
          </p>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-semibold text-on-surface">How it works</h3>
        <p className="mb-2 text-xs text-grey-600">
          Each part gets 0 to 100 points. The rating is their average, where a part with a higher percentage counts more. A part that
          doesn&apos;t apply is left out.
        </p>
        <ul className="divide-y divide-grey-100">
          {rules.map((rule) => {
            const part = rating.parts.find((p) => p.key === rule.key);
            return (
              <li key={rule.key} className="py-3">
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span className="font-medium text-on-surface">
                    {rule.label} <span className="text-xs font-normal text-grey-500">counts {rule.weight}%</span>
                  </span>
                  {part && <span className="shrink-0 font-semibold text-ink">{part.score == null ? "doesn't apply" : part.score}</span>}
                </div>
                {part?.score != null && (
                  <>
                    <ProgressBar percent={part.score} className="my-1.5" barClassName={barColor(part.score)} />
                    <p className="text-xs font-medium text-grey-700">{part.fact}</p>
                  </>
                )}
                <p className="mt-0.5 text-xs text-grey-500">{rule.text}</p>
              </li>
            );
          })}
        </ul>
      </div>

      {rating.complaints.length > 0 && (
        <div>
          <h3 className="mb-1 text-sm font-semibold text-on-surface">Complaints that counted</h3>
          <ul className="divide-y divide-grey-100 text-sm">
            {rating.complaints.map((c) => (
              <li key={c.id} className="flex items-start justify-between gap-3 py-2">
                <span className="min-w-0">
                  {c.title}
                  <span className="block text-xs text-grey-500">
                    {[formatDate(c.date), c.siteName, c.fromClient ? "from the client" : null].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className={cn("shrink-0 text-xs font-semibold", c.fromClient ? "text-error" : "text-grey-700")}>counts {c.points}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function MyRatingModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { data, isLoading, error } = useMyRating(open);
  return (
    <Modal open={open} onClose={onClose} title="My rating as a cleaner">
      {isLoading ? (
        <div className="flex justify-center py-8"><LoadingSpinner /></div>
      ) : data?.rating ? (
        <RatingDetails rating={data.rating} rules={data.rules} />
      ) : (
        <p role="alert" className="text-sm text-error">{getErrorMessage(error)}</p>
      )}
    </Modal>
  );
}

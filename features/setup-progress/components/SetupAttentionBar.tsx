"use client";

import { attentionText, isReady, type SetupProgress } from "@/features/setup-progress/lib/progress";

/** How many still need attention, and a switch to list only those. */
export function SetupAttentionBar({
  list,
  noun,
  only,
  onOnlyChange,
}: {
  list: SetupProgress[];
  noun: string;
  only: boolean;
  onOnlyChange: (only: boolean) => void;
}) {
  if (list.length === 0) return null;
  const waiting = list.some((p) => !isReady(p));
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-grey-700">
      <p>{attentionText(list, noun)}</p>
      {waiting && (
        <label className="flex cursor-pointer items-center gap-2 font-medium text-on-surface">
          <input type="checkbox" checked={only} onChange={(e) => onOnlyChange(e.target.checked)} className="h-4 w-4 accent-primary" />
          Show only these
        </label>
      )}
    </div>
  );
}

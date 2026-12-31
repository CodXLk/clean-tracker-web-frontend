"use client";

import { isReady, type SetupProgress } from "@/features/setup-progress/lib/progress";
import { SetupProgressBar } from "./SetupProgressBar";

/** A site or work order's setup percentage; opens its checklist. */
export function SetupProgressButton({ progress, name, onOpen }: { progress?: SetupProgress; name: string; onOpen: () => void }) {
  if (!progress) return <span className="text-xs text-grey-400">—</span>;
  const left = progress.total - progress.done;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={`Setup of ${name}: ${progress.percent}%. Open the checklist`}
      className="flex w-28 flex-col gap-1 rounded-lg p-1 text-left transition-colors hover:bg-grey-100"
    >
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-sm font-semibold text-on-surface">{progress.percent}%</span>
        <span className="text-xs text-grey-600">{isReady(progress) ? "Ready" : `${left} to do`}</span>
      </span>
      <SetupProgressBar percent={progress.percent} label={`Setup of ${name}`} className="w-full" />
    </button>
  );
}

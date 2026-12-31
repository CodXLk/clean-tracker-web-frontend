"use client";

import { Check, Circle } from "lucide-react";
import { Modal } from "@/components/shared/Modal";
import { isReady, type SetupFix, type SetupProgress } from "@/features/setup-progress/lib/progress";
import { SetupProgressBar } from "./SetupProgressBar";

/** What is done and what is missing before a site or work order can run, with a way to each missing part. */
export function SetupChecklistModal({
  name,
  noun,
  progress,
  fix,
  onClose,
}: {
  name: string;
  noun: string;
  progress: SetupProgress;
  /** Null when nothing can be done about an item here, e.g. waiting for someone to accept. */
  fix: (key: string) => SetupFix | null;
  onClose: () => void;
}) {
  return (
    <Modal open onClose={onClose} title="Setup checklist" description={name}>
      <div className="mb-4 flex flex-col gap-2">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-2xl font-semibold text-ink">{progress.percent}%</p>
          <p className="text-sm text-body-2">
            {isReady(progress) ? `This ${noun} is ready.` : `${progress.done} of ${progress.total} done`}
          </p>
        </div>
        <SetupProgressBar percent={progress.percent} label={`Setup of ${name}`} className="h-2" />
      </div>
      <ul className="divide-y divide-grey-100">
        {progress.items.map((item) => {
          const action = item.done ? null : fix(item.key);
          return (
            <li key={item.key} className="flex items-center gap-3 py-2.5">
              {item.done ? (
                <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-success text-white">
                  <Check size={13} strokeWidth={3} aria-hidden="true" />
                </span>
              ) : (
                <Circle size={20} className="shrink-0 text-grey-400" aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-on-surface">
                  {item.label}
                  <span className="sr-only">{item.done ? " (done)" : " (not done)"}</span>
                </p>
                {item.detail && <p className="text-xs text-grey-600">{item.detail}</p>}
              </div>
              {action && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    action.run();
                  }}
                  aria-label={`${action.label}: ${item.label}`}
                  className="shrink-0 rounded-full border border-grey-300 px-3 py-1.5 text-xs font-semibold text-on-surface transition-colors hover:bg-grey-100"
                >
                  {action.label}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </Modal>
  );
}

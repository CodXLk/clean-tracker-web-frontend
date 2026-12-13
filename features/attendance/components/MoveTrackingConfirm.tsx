"use client";

import { Smartphone } from "lucide-react";
import { ModalPortal } from "@/components/shared/ModalPortal";

interface MoveTrackingConfirmProps {
  onContinue: () => void;
  onCancel: () => void;
}

/**
 * Asked before the web resumes a phone-tracked (GEOFENCE) session: resuming here hands tracking
 * over to this browser (the session becomes HEARTBEAT).
 */
export function MoveTrackingConfirm({ onContinue, onCancel }: MoveTrackingConfirmProps) {
  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="move-tracking-title"
      >
        <div className="absolute inset-0 bg-black/50" onClick={onCancel} aria-hidden="true" />
        <div className="relative z-10 w-full max-w-md rounded-3xl bg-surface shadow-2xl">
          <div className="flex items-center gap-2 px-5 pt-5">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Smartphone size={18} aria-hidden="true" />
            </span>
            <h2 id="move-tracking-title" className="text-base font-semibold text-on-surface">
              Resume in this browser?
            </h2>
          </div>
          <p className="px-5 pt-3 text-sm text-grey-700">
            Resuming here moves tracking to this browser. Your phone will stop tracking this shift, and the shift
            pauses whenever this tab is closed.
          </p>
          <div className="flex gap-3 px-5 pb-5 pt-4">
            <button
              type="button"
              onClick={onCancel}
              className="flex-1 rounded-xl border border-grey-300 px-4 py-2.5 text-sm font-medium text-on-surface transition-colors hover:bg-grey-100"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onContinue}
              className="flex-1 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:opacity-90"
            >
              Continue
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
}

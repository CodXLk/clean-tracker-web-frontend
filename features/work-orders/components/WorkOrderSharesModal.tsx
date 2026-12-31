"use client";

import { X } from "lucide-react";
import { ModalPortal } from "@/components/shared/ModalPortal";
import { WorkOrderSharesPanel } from "./WorkOrderSharesPanel";

interface WorkOrderSharesModalProps {
  workOrderId: string;
  poId?: string | null;
  completeTasks?: boolean;
  onClose: () => void;
  onCompleted?: () => void;
}

/** The cleaners share in a window of its own; see {@link WorkOrderSharesPanel}. */
export function WorkOrderSharesModal({ workOrderId, poId, completeTasks = false, onClose, onCompleted }: WorkOrderSharesModalProps) {
  return (
    <ModalPortal>
      <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/40 p-4">
        <div className="flex max-h-[90vh] w-full max-w-2xl flex-col rounded-2xl bg-white p-5 shadow-xl">
          <div className="mb-1 flex items-center justify-between">
            <h2 className="text-base font-semibold text-on-surface">
              {completeTasks ? "Mark tasks completed" : "Cleaners share"}
              {poId && <span className="ml-2 text-xs font-normal text-grey-500">PO {poId}</span>}
            </h2>
            <button type="button" aria-label="Close" onClick={onClose} className="rounded-full p-1 text-grey-400 hover:bg-grey-100">
              <X size={18} />
            </button>
          </div>
          <WorkOrderSharesPanel workOrderId={workOrderId} completeTasks={completeTasks} onClose={onClose} onCompleted={onCompleted} />
        </div>
      </div>
    </ModalPortal>
  );
}

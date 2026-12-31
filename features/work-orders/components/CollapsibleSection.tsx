"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils/cn";

/** A section that starts closed. Its content is only created once opened, and then keeps what was typed in it. */
export function CollapsibleSection({ title, summary, children }: { title: string; summary?: ReactNode; children: ReactNode }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(false);
  return (
    <div className="rounded-xl border border-line bg-white">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => {
          setOpen((o) => !o);
          setOpened(true);
        }}
        className="flex w-full items-center gap-3 rounded-xl px-3.5 py-3 text-left transition-colors hover:bg-grey-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <span className="min-w-0 flex-1 text-sm font-medium text-on-surface">{title}</span>
        {summary && <span className="shrink-0 text-xs text-grey-600">{summary}</span>}
        <ChevronDown size={16} aria-hidden="true" className={cn("shrink-0 text-grey-600 transition-transform", open && "rotate-180")} />
      </button>
      <div id={id} hidden={!open} className="border-t border-line p-3.5">
        {opened && children}
      </div>
    </div>
  );
}

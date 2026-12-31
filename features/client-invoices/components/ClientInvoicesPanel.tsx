"use client";

import { useState } from "react";
import { cn } from "@/lib/utils/cn";
import { SiteInvoices } from "./SiteInvoices";
import { WorkOrderInvoices } from "./WorkOrderInvoices";

const VIEWS = [
  { id: "sites", label: "Sites" },
  { id: "workOrders", label: "Work orders" },
] as const;

/** Invoices sent to clients: for the regular cleaning of sites, and for work orders. Management only. */
export function ClientInvoicesPanel() {
  const [view, setView] = useState<(typeof VIEWS)[number]["id"]>("sites");
  return (
    <div className="flex flex-col gap-4">
      <div role="group" aria-label="Invoices for" className="flex gap-6 border-b border-grey-300">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={view === v.id}
            onClick={() => setView(v.id)}
            className={cn(
              "-mb-px border-b-2 px-1 pb-2 text-sm font-medium transition-colors",
              view === v.id ? "border-primary text-primary" : "border-transparent text-grey-600 hover:text-on-surface",
            )}
          >
            {v.label}
          </button>
        ))}
      </div>
      {view === "sites" ? <SiteInvoices /> : <WorkOrderInvoices />}
    </div>
  );
}

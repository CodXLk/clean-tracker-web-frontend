"use client";

import { useIsDrawerNav } from "@/components/layout/AppNav";
import { SupportStaffSection } from "@/features/support/components/SupportStaffSection";
import { cn } from "@/lib/utils/cn";

export default function SupportPage() {
  const useDrawerNav = useIsDrawerNav();

  return (
    <div
      className="min-h-screen"
      style={{
        background:
          "radial-gradient(ellipse at top left, rgba(71,114,115,0.18) 0%, transparent 60%), #F5F5F5",
      }}
    >
      {!useDrawerNav && (
        <div className="lg:hidden">
          <header className="bg-primary rounded-b-[40px] px-5 pt-8 pb-8 mb-5">
            <div className="mx-auto max-w-2xl lg:max-w-5xl">
              <h1 className="text-2xl font-semibold leading-tight text-white">Support</h1>
              <p className="text-xs text-white/70">Ask colleagues for help, or lend a hand</p>
            </div>
          </header>
        </div>
      )}

      <main
        className={cn(
          "mx-auto max-w-2xl px-5 pb-28 lg:max-w-5xl",
          !useDrawerNav ? "pt-5 -mt-5" : "pt-5",
        )}
      >
        <SupportStaffSection />
      </main>
    </div>
  );
}

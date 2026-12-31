"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useUIStore } from "@/store/ui.store";
import { NotificationBell } from "@/components/admin/NotificationBell";
import { AppNav, useIsDrawerNav, sectionTitle } from "@/components/layout/AppNav";
import { UserAvatar } from "@/components/shared/UserAvatar";
import { WithSantaHat } from "@/components/seasonal/SantaHat";
import { useMe } from "@/features/auth/hooks/useMe";
import { AssignmentAlertsModal } from "@/features/assignment-approvals/components/AssignmentAlertsModal";
import { useSeason } from "@/lib/seasonal/useSeasonalEffects";

// Fetched only when rendered (in season and switched on), so they add nothing to the bundle the rest of the year.
const ChristmasIntro = dynamic(() => import("@/components/seasonal/ChristmasIntro"), { ssr: false });
const NewYearIntro = dynamic(() => import("@/components/seasonal/NewYearIntro"), { ssr: false });

const MANAGEMENT_ROLES = new Set(["SUPER_ADMIN", "COMPANY_ADMIN", "CLIENT_SERVICE_MANAGER"]);

interface AppShellProps {
  children: React.ReactNode;
}

/**
 * Single shell wrapping every authenticated page — desktop sidebar / mobile
 * bottom-bar-or-drawer nav (see AppNav), plus the shared title+bell top bar.
 * The bar always shows on desktop; on mobile it only shows when the nav is in
 * drawer mode (>5 items) — when the nav has ≤5 items, mobile uses the
 * cleaner-style bottom tab bar instead, and each page renders its own green
 * PageHeader there rather than this bar.
 */
export function AppShell({ children }: AppShellProps) {
  const setMobileNav = useUIStore((s) => s.setMobileNav);
  const headerAction = useUIStore((s) => s.headerAction);
  const pathname = usePathname();
  const title = sectionTitle(pathname);
  const useDrawerNav = useIsDrawerNav();
  const me = useMe().data;
  const isManagement = MANAGEMENT_ROLES.has(me?.role ?? "");
  const christmas = useSeason("christmas");
  const newYear = useSeason("newYear");

  return (
    <div className="min-h-screen bg-surface-muted">
      <AppNav />

      <div className="lg:pl-64">
        <header
          className={cn(
            "sticky top-0 z-30 h-16 shrink-0 items-center gap-3 bg-surface-muted px-4 lg:flex lg:px-8",
            useDrawerNav ? "flex" : "hidden",
          )}
        >
          {useDrawerNav && (
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileNav(true)}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
            >
              <Menu size={20} aria-hidden="true" />
            </button>
          )}
          <h1 className="min-w-0 flex-1 truncate text-xl font-bold text-on-surface lg:text-2xl">
            {title}
          </h1>
          <div className="flex shrink-0 items-center gap-1">
            {headerAction && (
              <button
                type="button"
                onClick={headerAction.onClick}
                aria-label={headerAction.label}
                className="flex h-10 w-10 items-center justify-center rounded-xl text-grey-600 transition-colors hover:bg-grey-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <headerAction.icon size={20} aria-hidden="true" />
              </button>
            )}
            <NotificationBell />
            {/* Narrow screens: the user's own avatar next to the bell (wide screens show them in the sidebar). */}
            <Link
              href="/dashboard/profile"
              aria-label="Profile"
              className="ml-3 translate-y-1.5 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:hidden"
            >
              <WithSantaHat size={32}>
                <UserAvatar
                  userId={me?.id ?? ""}
                  hasPhoto={me?.hasPhoto}
                  firstName={me?.firstName}
                  lastName={me?.lastName}
                  size={32}
                />
              </WithSantaHat>
            </Link>
          </div>
        </header>

        {children}
      </div>

      <AssignmentAlertsModal enabled={isManagement} />
      {christmas && <ChristmasIntro />}
      {newYear && <NewYearIntro />}
    </div>
  );
}

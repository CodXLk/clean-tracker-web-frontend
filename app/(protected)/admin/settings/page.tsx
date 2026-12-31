"use client";

import { canManageSettings } from "@/lib/auth/roles";
import { useMe } from "@/features/auth/hooks/useMe";
import { SeasonalEffectSettings } from "@/features/settings/components/SeasonalEffectSettings";

/** App-wide settings (super admins only; proxy.ts sends everyone else away). */
export default function SettingsPage() {
  const { data: me } = useMe();
  return (
    <div className="p-6 lg:p-8">
      <div className="mx-auto max-w-3xl">{canManageSettings(me?.role) && <SeasonalEffectSettings />}</div>
    </div>
  );
}

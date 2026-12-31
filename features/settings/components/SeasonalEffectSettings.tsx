"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Play } from "lucide-react";
import { LoadingSpinner } from "@/components/shared/LoadingSpinner";
import { getErrorMessage } from "@/features/users/hooks/useCreateUser";
import { flagYear, type SeasonalEffect } from "@/lib/seasonal/seasons";
import { useSeasonalEffects, useSetSeasonalEffect } from "@/lib/seasonal/useSeasonalEffects";
import { cn } from "@/lib/utils/cn";

const ChristmasOverlay = dynamic(() => import("@/components/seasonal/ChristmasIntro").then((m) => m.ChristmasOverlay), { ssr: false });
const NewYearOverlay = dynamic(() => import("@/components/seasonal/NewYearIntro").then((m) => m.NewYearOverlay), { ssr: false });

const EFFECTS: { effect: SeasonalEffect; title: string; description: string; dates: string }[] = [
  {
    effect: "christmas",
    title: "Christmas",
    description: "Snowfall, Santa's sleigh and Santa hats on the header photo.",
    dates: "Shows 1–31 December",
  },
  {
    effect: "newYear",
    title: "New Year",
    description: `Fireworks and a plane flying a ${flagYear()} flag.`,
    dates: "Shows 1–7 January",
  },
];

/** Switches for the Christmas and New Year effects, for everyone on web and mobile. */
export function SeasonalEffectSettings() {
  const effects = useSeasonalEffects();
  const save = useSetSeasonalEffect();
  const [preview, setPreview] = useState<SeasonalEffect | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  function play(effect: SeasonalEffect) {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReducedMotion(reduced);
    if (!reduced) setPreview(effect);
  }

  return (
    <section className="rounded-2xl bg-surface p-5 shadow-sm">
      <h2 className="text-base font-semibold text-on-surface">Seasonal effects</h2>
      <p className="mt-1 text-sm text-grey-600">
        Everyone sees these on web and mobile the first time they open the app each day. Turning one off stops it for everyone.
      </p>

      {effects.isLoading ? (
        <div className="flex justify-center py-10">
          <LoadingSpinner />
        </div>
      ) : !effects.data ? (
        <p role="alert" className="mt-4 text-sm font-medium text-error">{getErrorMessage(effects.error)}</p>
      ) : (
        <ul className="mt-3 divide-y divide-grey-100">
          {EFFECTS.map(({ effect, title, description, dates }) => {
            const on = effects.data[effect];
            const saving = save.isPending && save.variables?.[effect] !== undefined;
            return (
              <li key={effect} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
                <div className="min-w-56 flex-1">
                  <p className="text-sm font-semibold text-on-surface">{title}</p>
                  <p className="text-sm text-grey-600">{description}</p>
                  <p className="text-xs text-grey-600">{dates}</p>
                </div>
                <button
                  type="button"
                  onClick={() => play(effect)}
                  disabled={preview !== null}
                  aria-label={`Preview ${title}`}
                  className="flex items-center gap-1.5 rounded-full border border-grey-300 px-3.5 py-2 text-xs font-semibold text-on-surface transition-colors hover:bg-grey-100 disabled:opacity-50"
                >
                  <Play size={13} aria-hidden="true" />
                  {preview === effect ? "Playing…" : "Preview"}
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label={title}
                  disabled={save.isPending}
                  onClick={() => save.mutate({ [effect]: !on })}
                  className="flex items-center gap-2 rounded-full p-1 disabled:opacity-60"
                >
                  <span className="w-7 text-right text-xs font-semibold text-grey-700">{saving ? "…" : on ? "On" : "Off"}</span>
                  <span className={cn("relative h-6 w-11 rounded-full transition-colors", on ? "bg-primary" : "bg-grey-300")}>
                    <span className={cn("absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform", on && "translate-x-5")} />
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {save.isError && <p role="alert" className="mt-2 text-sm font-medium text-error">{getErrorMessage(save.error)}</p>}
      {reducedMotion && (
        <p role="status" className="mt-2 text-sm text-grey-700">
          This device is set to reduce motion, so the effects don&apos;t play on it.
        </p>
      )}

      {preview === "christmas" && <ChristmasOverlay onDone={() => setPreview(null)} />}
      {preview === "newYear" && <NewYearOverlay onDone={() => setPreview(null)} />}
    </section>
  );
}

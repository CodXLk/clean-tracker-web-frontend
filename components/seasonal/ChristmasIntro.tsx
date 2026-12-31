"use client";

import { useEffect, useRef } from "react";
import { useDailyIntro } from "@/lib/seasonal/useDailyIntro";
import { SantaSleigh } from "./SantaSleigh";

const FLAKES = 24;
/** Fallback unmount in case the fade's animationend never fires (tab hidden, etc.). */
const MAX_MS = 10000;

/** Deterministic spread (no Math.random) so every flake differs without per-render randomness. */
const FLAKE_STYLES = Array.from({ length: FLAKES }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  fontSize: `${12 + ((i * 7) % 4) * 3}px`,
  animationDuration: `${2.2 + ((i * 13) % 10) * 0.14}s`,
  animationDelay: `${((i * 11) % 8) * 0.11}s`,
}));

/** Once a day in December. Loaded lazily, only while the effect is on. */
export default function ChristmasIntro() {
  const [show, done] = useDailyIntro("christmas");
  return show ? <ChristmasOverlay onDone={done} /> : null;
}

/**
 * Light snowfall, then Santa's sleigh slides across the top. Pure CSS (transform/opacity, GPU-composited, no JS
 * per frame), ignores the pointer, and hidden for reduced motion.
 */
export function ChristmasOverlay({ onDone }: { onDone: () => void }) {
  const finish = useRef(onDone);
  useEffect(() => {
    finish.current = onDone;
  }, [onDone]);
  useEffect(() => {
    const timer = setTimeout(() => finish.current(), MAX_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pw-xmas pointer-events-none fixed inset-0 z-[90] overflow-hidden"
      // Unmount once the whole layer has faded out (child animations bubble here too, so check which).
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget && e.animationName === "pw-xmas-fade") onDone();
      }}
    >
      {FLAKE_STYLES.map((style, i) => (
        <span key={i} className="pw-xmas-flake" style={style}>
          ❄
        </span>
      ))}
      <div className="pw-xmas-sleigh">
        <SantaSleigh className="pw-xmas-bob block h-auto w-full" />
      </div>
    </div>
  );
}

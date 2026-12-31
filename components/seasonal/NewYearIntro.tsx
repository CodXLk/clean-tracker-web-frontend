"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import {
  BURST_MS,
  FADE_MS,
  FIREWORKS,
  NEW_YEAR_MS,
  PLANE_DELAY_MS,
  PLANE_MS,
  ROCKET_MS,
  SPARKS,
  sparkAngle,
  sparkRadius,
} from "@/lib/seasonal/fireworks";
import { flagYear } from "@/lib/seasonal/seasons";
import { useDailyIntro } from "@/lib/seasonal/useDailyIntro";
import { NewYearPlane } from "./NewYearPlane";

/** Once a day from Jan 1 to 7. Loaded lazily, only while the effect is on. */
export default function NewYearIntro() {
  const [show, done] = useDailyIntro("newYear");
  return show ? <NewYearOverlay onDone={done} /> : null;
}

/**
 * Fireworks shoot up and pop while a plane slowly tows the year from right to left. Pure CSS (transform/opacity,
 * GPU-composited, no JS per frame), ignores the pointer, and hidden for reduced motion.
 */
export function NewYearOverlay({ onDone }: { onDone: () => void }) {
  const finish = useRef(onDone);
  useEffect(() => {
    finish.current = onDone;
  }, [onDone]);
  useEffect(() => {
    const timer = setTimeout(() => finish.current(), NEW_YEAR_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pw-ny pointer-events-none fixed inset-0 z-[90] overflow-hidden"
      style={{ animationDelay: `${NEW_YEAR_MS - FADE_MS}ms`, animationDuration: `${FADE_MS}ms` }}
    >
      {FIREWORKS.map((firework, i) => (
        // Bigger on wide screens, where a phone-sized firework would look lost.
        <div key={i} className="absolute lg:scale-[1.7]" style={{ left: `${firework.left}%`, top: `${firework.top}%` }}>
          <span
            className="pw-ny-rocket"
            style={{ background: firework.colors[0], animationDelay: `${firework.delay}ms`, animationDuration: `${ROCKET_MS}ms` }}
          />
          <span
            className="pw-ny-pop"
            style={{ background: firework.colors[1], animationDelay: `${firework.delay + ROCKET_MS}ms` }}
          />
          {Array.from({ length: SPARKS }, (_, s) => (
            <span
              key={s}
              className="pw-ny-spark"
              style={
                {
                  "--angle": `${sparkAngle(s)}deg`,
                  "--reach": `${-sparkRadius(s, firework.radius)}px`,
                  background: firework.colors[s % 2],
                  animationDelay: `${firework.delay + ROCKET_MS}ms`,
                  animationDuration: `${BURST_MS}ms`,
                } as CSSProperties
              }
            />
          ))}
        </div>
      ))}
      <div className="pw-ny-plane" style={{ animationDelay: `${PLANE_DELAY_MS}ms`, animationDuration: `${PLANE_MS}ms` }}>
        <NewYearPlane year={flagYear()} className="pw-ny-bob block h-auto w-full" />
      </div>
    </div>
  );
}

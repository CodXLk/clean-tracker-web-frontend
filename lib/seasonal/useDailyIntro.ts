"use client";

import { useEffect, useState } from "react";
import { INTRO_KEYS, todayKey, type SeasonalEffect } from "@/lib/seasonal/seasons";

function dueToday(effect: SeasonalEffect): boolean {
  try {
    return window.localStorage.getItem(INTRO_KEYS[effect]) !== todayKey();
  } catch {
    return false;
  }
}

/** Plays an effect's intro on the first page load of the day. For components that only render in the browser. */
export function useDailyIntro(effect: SeasonalEffect): [show: boolean, done: () => void] {
  const [show, setShow] = useState(() => dueToday(effect));
  useEffect(() => {
    if (!show) return;
    try {
      window.localStorage.setItem(INTRO_KEYS[effect], todayKey());
    } catch {
      // Private mode / storage disabled: the intro may simply play again.
    }
  }, [show, effect]);
  return [show, () => setShow(false)];
}

"use client";

import { useSyncExternalStore } from "react";

const INTRO_KEY = "pw.xmas.intro";
const PREVIEW_KEY = "pw.xmas.preview";

function todayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
}

const noopSubscribe = () => () => {};

/**
 * Preview outside December: open any page with `?xmas=preview` (kept for the browser tab, the intro
 * replays on every full page load); `?xmas=off` ends it. For local testing, NEXT_PUBLIC_XMAS_PREVIEW=1
 * in .env.local turns it on for every page.
 */
function isPreview(): boolean {
  if (process.env.NEXT_PUBLIC_XMAS_PREVIEW === "1") return true;
  try {
    const flag = new URLSearchParams(window.location.search).get("xmas");
    if (flag === "preview") window.sessionStorage.setItem(PREVIEW_KEY, "1");
    if (flag === "off") window.sessionStorage.removeItem(PREVIEW_KEY);
    return window.sessionStorage.getItem(PREVIEW_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * Christmas season (Dec 1–31, the visitor's clock). Read in the browser only — the server renders
 * "not Christmas", so there is never a hydration mismatch and nothing extra is sent outside December.
 */
export function useIsChristmas(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => new Date().getMonth() === 11 || isPreview(),
    () => false,
  );
}

/** Whether today's snowfall + sleigh intro hasn't played yet (browser only). */
export function introDueToday(): boolean {
  if (isPreview()) return true;
  try {
    return window.localStorage.getItem(INTRO_KEY) !== todayKey();
  } catch {
    return false;
  }
}

export function markIntroShown(): void {
  try {
    window.localStorage.setItem(INTRO_KEY, todayKey());
  } catch {
    // Private mode / storage disabled — the intro may simply play again.
  }
}

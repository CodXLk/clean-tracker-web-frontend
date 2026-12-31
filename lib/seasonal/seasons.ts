export type SeasonalEffect = "christmas" | "newYear";

/** The days an effect belongs to, on the device's own clock: Dec 1–31, and Jan 1–7. */
export function inSeason(effect: SeasonalEffect, now = new Date()): boolean {
  return effect === "christmas" ? now.getMonth() === 11 : now.getMonth() === 0 && now.getDate() <= 7;
}

/** The year on the New Year flag: this one in January, the coming one when previewed late in the year. */
export function flagYear(now = new Date()): number {
  return now.getFullYear() + (now.getMonth() === 11 ? 1 : 0);
}

export function todayKey(now = new Date()): string {
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}

export const INTRO_KEYS: Record<SeasonalEffect, string> = { christmas: "pw.xmas.intro", newYear: "pw.newyear.intro" };

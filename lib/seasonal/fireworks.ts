/** How long the New Year intro runs, fade included. */
export const NEW_YEAR_MS = 12000;
export const FADE_MS = 700;
export const PLANE_DELAY_MS = 500;
/** Slow on purpose, so the flag can be read. */
export const PLANE_MS = 10000;
export const ROCKET_MS = 700;
export const BURST_MS = 1500;
export const SPARKS = 16;

/** Where (percent of the screen) and when each firework pops. Sparks alternate between its two colours. */
export const FIREWORKS = [
  { left: 24, top: 34, delay: 200, radius: 92, colors: ["#F08519", "#FACC15"] },
  { left: 74, top: 26, delay: 1000, radius: 108, colors: ["#EC4899", "#A855F7"] },
  { left: 46, top: 46, delay: 1900, radius: 84, colors: ["#22C55E", "#FACC15"] },
  { left: 16, top: 52, delay: 2800, radius: 100, colors: ["#3B82F6", "#22D3EE"] },
  { left: 84, top: 48, delay: 3700, radius: 90, colors: ["#EF4444", "#F08519"] },
  { left: 36, top: 24, delay: 4600, radius: 112, colors: ["#A855F7", "#3B82F6"] },
  { left: 64, top: 40, delay: 5500, radius: 104, colors: ["#FACC15", "#EC4899"] },
  { left: 80, top: 34, delay: 7300, radius: 110, colors: ["#F08519", "#3B82F6"] },
  { left: 50, top: 30, delay: 8300, radius: 118, colors: ["#EF4444", "#FACC15"] },
  { left: 28, top: 44, delay: 6400, radius: 96, colors: ["#22D3EE", "#22C55E"] },
] as const;

/** Every other spark flies less far, which gives each firework an inner and an outer ring. */
export const sparkRadius = (index: number, radius: number) => Math.round(index % 2 === 0 ? radius : radius * 0.6);
export const sparkAngle = (index: number) => Math.round((360 / SPARKS) * index);

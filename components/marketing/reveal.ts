import type { CSSProperties } from "react";

/** Inline style for a staggered scroll reveal (see `[data-reveal]` in globals.css). */
export function revealDelay(ms: number): CSSProperties {
    return { "--reveal-delay": `${ms}ms` } as CSSProperties;
}

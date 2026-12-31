"use client";

import { cn } from "@/lib/utils/cn";
import { useSeason } from "@/lib/seasonal/useSeasonalEffects";

/** Red Santa hat drawn in SVG (no image asset). Renders nothing outside the Christmas season. */
export function SantaHat({ size, className }: { size: number; className?: string }) {
  const christmas = useSeason("christmas");
  if (!christmas) return null;
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={cn("pointer-events-none", className)}
    >
      <path d="M8 46 C 16 28, 30 12, 52 9 C 47 22, 49 34, 56 44 Z" fill="#D7263D" />
      <path d="M20 30 C 28 20, 38 14, 50 11 C 44 16, 36 22, 30 34 Z" fill="#B91C2E" opacity={0.55} />
      <rect x={3} y={41} width={56} height={13} rx={6.5} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1.5} />
      <circle cx={53} cy={9} r={7} fill="#FFFFFF" stroke="#CBD5E1" strokeWidth={1.5} />
    </svg>
  );
}

/**
 * Places the hat over the top-left edge of whatever it wraps (a header avatar or the logo tile),
 * tilted like the VLC cone. The wrapped element can keep clipping itself to a circle.
 */
export function WithSantaHat({
  size,
  children,
  hatClassName,
  className,
}: {
  size: number;
  children: React.ReactNode;
  /** e.g. "hidden lg:block" to only show the hat at some breakpoints. */
  hatClassName?: string;
  className?: string;
}) {
  return (
    <span className={cn("relative inline-flex shrink-0", className)} style={{ width: size, height: size }}>
      {children}
      <span
        className={cn("absolute", hatClassName)}
        style={{
          top: -Math.round(size * 0.4),
          left: -Math.round(size * 0.23),
          transform: "rotate(-28deg)",
        }}
      >
        {/* Sits outside the circle, brim resting on the border, so the photo stays fully visible. */}
        <SantaHat size={Math.round(size * 0.66)} className="block" />
      </span>
    </span>
  );
}

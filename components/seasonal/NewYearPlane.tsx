/**
 * A small plane towing a flag with the year, drawn in SVG. Faces left: it flies in from the right.
 */
export function NewYearPlane({ year, className }: { year: number; className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 430 96" className={className}>
      {/* Tow lines */}
      <path d="M146 44 L168 46 L186 15 M168 46 L186 81" stroke="#64748B" strokeWidth={1.8} fill="none" />
      {/* Flag */}
      <path
        d="M186 14 Q 244 3 303 14 T 422 14 L 408 48 L422 82 Q 363 93 303 82 T 186 82 Z"
        fill="#0F4C4C"
        stroke="#FACC15"
        strokeWidth={2.5}
        strokeLinejoin="round"
      />
      <text x={298} y={36} textAnchor="middle" fontSize={14} fontWeight="700" letterSpacing={1.5} fill="#FFFFFF">
        HAPPY NEW YEAR
      </text>
      <text x={298} y={70} textAnchor="middle" fontSize={35} fontWeight="900" letterSpacing={3} fill="#FDE68A">
        {year}
      </text>
      {/* Plane */}
      <path d="M118 36 L136 8 L150 8 L147 41 Z" fill="#F08519" />
      <path d="M122 42 L152 34 L158 38 L132 47 Z" fill="#C96A0F" />
      <path d="M8 46 Q 16 30 48 29 L106 32 Q 134 34 148 40 L148 47 Q 122 59 60 60 Q 18 60 8 46 Z" fill="#FFFFFF" stroke="#94A3B8" strokeWidth={1.5} />
      <path d="M8 46 Q 12 38 22 34 Q 18 46 24 57 Q 12 54 8 46 Z" fill="#F08519" />
      <path d="M28 41 Q 34 33 46 33 L46 42 Z" fill="#7DD3FC" stroke="#94A3B8" strokeWidth={1} />
      <circle cx={60} cy={39} r={3.4} fill="#7DD3FC" />
      <circle cx={74} cy={39} r={3.4} fill="#7DD3FC" />
      <circle cx={88} cy={39.5} r={3.4} fill="#7DD3FC" />
      <circle cx={102} cy={40} r={3.4} fill="#7DD3FC" />
      <path d="M26 51 Q 80 55 140 46" stroke="#F08519" strokeWidth={3} fill="none" />
      <path d="M58 50 L98 50 L122 78 L106 80 Z" fill="#C96A0F" />
      <path d="M62 50 L94 50 L112 70 Z" fill="#F08519" />
    </svg>
  );
}

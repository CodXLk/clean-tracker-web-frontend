/**
 * Santa's sleigh with two flying reindeer (lead one is Rudolph), drawn in SVG — a few KB, no image
 * asset, identical on every browser. Faces left: it slides in from the right.
 */
function Reindeer({ x, y, rudolph = false }: { x: number; y: number; rudolph?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M52 44 L64 52 M55 42 L68 46" stroke="#7A4A26" strokeWidth={3.5} strokeLinecap="round" />
      <path d="M22 46 L11 55 M27 47 L19 58" stroke="#8B5A2B" strokeWidth={3.5} strokeLinecap="round" />
      <path d="M56 36 Q 63 33 62 39 Z" fill="#7A4A26" />
      <ellipse cx={37} cy={40} rx={21} ry={9.5} fill="#8B5A2B" />
      <ellipse cx={37} cy={44} rx={15} ry={4.5} fill="#C08A5B" />
      <path d="M17 39 L11 24 L19 21 L27 36 Z" fill="#8B5A2B" />
      <ellipse cx={10} cy={21} rx={8} ry={5} fill="#8B5A2B" />
      <path d="M17 17 Q 21 15 21 19 Z" fill="#7A4A26" />
      <circle cx={9} cy={19} r={1.2} fill="#1F2937" />
      {rudolph && <circle cx={2.5} cy={22} r={4.5} fill="#EF4444" opacity={0.25} />}
      <circle cx={2.5} cy={22} r={rudolph ? 2.8 : 1.6} fill={rudolph ? "#EF4444" : "#3B2A1A"} />
      <path
        d="M13 16 L16 5 M15 10 L20 8 M16 6 L19 1 M10 16 L8 6 M9 10 L4 8 M8 6 L6 1"
        stroke="#6B4423"
        strokeWidth={2}
        strokeLinecap="round"
        fill="none"
      />
      <path d="M24 38 Q 30 30 40 34" stroke="#C8102E" strokeWidth={2.5} fill="none" />
      <circle cx={31} cy={32.5} r={1.6} fill="#FACC15" />
    </g>
  );
}

export function SantaSleigh({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 310 82" className={className}>
      {/* Sparkle trail */}
      <g fill="#FDE68A">
        <circle cx={268} cy={44} r={2} />
        <circle cx={282} cy={38} r={1.5} />
        <circle cx={294} cy={47} r={1.2} />
        <circle cx={305} cy={41} r={1} />
        <path d="M276 54 l1.5 3.5 3.5 1.5 -3.5 1.5 -1.5 3.5 -1.5 -3.5 -3.5 -1.5 3.5 -1.5 z" />
      </g>
      <Reindeer x={0} y={4} rudolph />
      <Reindeer x={68} y={0} />
      {/* Reins */}
      <path d="M20 31 Q 90 18 140 34 T 196 40" stroke="#7C2D12" strokeWidth={1.5} fill="none" />
      {/* Gift sack */}
      <ellipse cx={236} cy={38} rx={13} ry={12} fill="#8B5E3C" />
      <path d="M229 28 Q 236 22 243 28" stroke="#6B4423" strokeWidth={2} fill="none" />
      <rect x={226} y={30} width={9} height={8} rx={1.5} fill="#22C55E" />
      <rect x={230} y={30} width={1.5} height={8} fill="#FDE68A" />
      {/* Santa */}
      <ellipse cx={205} cy={42} rx={14} ry={12} fill="#C8102E" />
      <rect x={191} y={44} width={28} height={4} fill="#1F2937" />
      <rect x={202} y={43.5} width={6} height={5} fill="#FACC15" />
      <path d="M195 36 Q 186 38 184 44" stroke="#C8102E" strokeWidth={5} strokeLinecap="round" fill="none" />
      <circle cx={184} cy={44} r={3} fill="#FFFFFF" />
      <circle cx={201} cy={25} r={7} fill="#F5C9A8" />
      <path d="M193 26 Q 194 38 202 38 Q 209 37 209 27 Q 205 31 201 30 Q 196 31 193 26 Z" fill="#FFFFFF" />
      <circle cx={198.5} cy={24} r={1} fill="#1F2937" />
      <path d="M194 21 Q 199 8 212 12 Q 207 16 208 22 Z" fill="#C8102E" />
      <rect x={193} y={19} width={16} height={4.5} rx={2.2} fill="#FFFFFF" />
      <circle cx={213} cy={12.5} r={3} fill="#FFFFFF" />
      {/* Sleigh */}
      <path
        d="M160 46 Q 157 70 177 70 L241 70 Q 254 70 256 56 L259 38 Q 246 47 230 47 L180 47 Q 170 47 167 41 Q 163 33 157 38 Q 155 42 160 46 Z"
        fill="#B91C1C"
      />
      <path d="M166 54 L250 54" stroke="#FACC15" strokeWidth={2} />
      <path d="M168 62 Q 205 66 248 62" stroke="#FACC15" strokeWidth={1.2} fill="none" opacity={0.8} />
      <path d="M176 70 L176 76 M236 70 L236 76" stroke="#D97706" strokeWidth={2.5} />
      <path d="M152 70 Q 150 78 162 78 L246 78 Q 258 78 258 70" stroke="#F59E0B" strokeWidth={3} fill="none" strokeLinecap="round" />
      <path d="M152 70 Q 150 64 156 64" stroke="#F59E0B" strokeWidth={3} fill="none" strokeLinecap="round" />
    </svg>
  );
}

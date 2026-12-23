const AUD = new Intl.NumberFormat("en-AU", { style: "currency", currency: "AUD" });

/** "$1,234.50" (negative amounts as "-$1,234.50"). */
export function aud(value: number | null | undefined): string {
  return value == null ? "—" : AUD.format(value);
}

/** yyyy-MM-dd → dd/MM/yyyy. */
export function day(iso: string | null | undefined): string {
  if (!iso) return "";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
}

/** "01/03/2027" or "01/03/2027 – 31/03/2027" for a span. */
export function span(from: string, to?: string | null): string {
  return !to || to === from ? day(from) : `${day(from)} – ${day(to)}`;
}

/** SNAKE_CASE → "Snake case". */
export function label(value: string | null | undefined): string {
  if (!value) return "";
  const s = value.replace(/_/g, " ").toLowerCase();
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function iso(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export interface DatePreset {
  id: string;
  label: string;
  range: () => { from: string; to: string };
}

/** Common report periods; the Australian financial year runs 1 July – 30 June. */
export const DATE_PRESETS: DatePreset[] = [
  {
    id: "this-month",
    label: "This month",
    range: () => {
      const now = new Date();
      return { from: iso(new Date(now.getFullYear(), now.getMonth(), 1)), to: iso(new Date(now.getFullYear(), now.getMonth() + 1, 0)) };
    },
  },
  {
    id: "last-month",
    label: "Last month",
    range: () => {
      const now = new Date();
      return { from: iso(new Date(now.getFullYear(), now.getMonth() - 1, 1)), to: iso(new Date(now.getFullYear(), now.getMonth(), 0)) };
    },
  },
  {
    id: "this-quarter",
    label: "This quarter",
    range: () => {
      const now = new Date();
      const q = Math.floor(now.getMonth() / 3) * 3;
      return { from: iso(new Date(now.getFullYear(), q, 1)), to: iso(new Date(now.getFullYear(), q + 3, 0)) };
    },
  },
  {
    id: "this-fy",
    label: "This financial year",
    range: () => {
      const now = new Date();
      const start = now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1;
      return { from: `${start}-07-01`, to: `${start + 1}-06-30` };
    },
  },
  {
    id: "last-fy",
    label: "Last financial year",
    range: () => {
      const now = new Date();
      const start = (now.getMonth() >= 6 ? now.getFullYear() : now.getFullYear() - 1) - 1;
      return { from: `${start}-07-01`, to: `${start + 1}-06-30` };
    },
  },
];

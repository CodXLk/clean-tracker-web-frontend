import { cn } from "@/lib/utils/cn";

export function SetupProgressBar({ percent, label, className }: { percent: number; label: string; className?: string }) {
  return (
    <span
      role="progressbar"
      aria-label={label}
      aria-valuenow={percent}
      aria-valuemin={0}
      aria-valuemax={100}
      className={cn("block h-1.5 overflow-hidden rounded-full bg-grey-200", className)}
    >
      <span className={cn("block h-full rounded-full", percent === 100 ? "bg-success" : "bg-primary")} style={{ width: `${percent}%` }} />
    </span>
  );
}

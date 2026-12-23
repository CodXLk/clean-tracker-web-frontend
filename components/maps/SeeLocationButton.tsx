import { MapPin } from "lucide-react";
import { siteLocationHref, type SiteLocation } from "@/components/maps/siteLocation";
import { cn } from "@/lib/utils/cn";

/** Opens a site in the device's maps app. Shows nothing when its location isn't known. */
export function SeeLocationButton({
  location,
  className,
}: {
  location: SiteLocation | null | undefined;
  className?: string;
}) {
  const href = siteLocationHref(location);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex items-center gap-1.5 self-start rounded-full border border-primary/40 bg-primary/5 px-3 py-1.5 text-xs font-semibold text-ink hover:bg-primary/10",
        className,
      )}
    >
      <MapPin size={14} aria-hidden /> See location
    </a>
  );
}

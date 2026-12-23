import { z } from "zod";

/** Mirrors backend SiteLocationResponse: use the pin when there is one, else the maps link, else the address. */
export const SiteLocationSchema = z.object({
  name: z.string().nullish(),
  latitude: z.number().nullish(),
  longitude: z.number().nullish(),
  mapsLink: z.string().nullish(),
  address: z.string().nullish(),
});
export type SiteLocation = z.infer<typeof SiteLocationSchema>;

/** Our /map page opens the place in the device's own maps app; null when the place isn't known. */
export function siteLocationHref(location: SiteLocation | null | undefined): string | null {
  if (!location) return null;
  const { latitude, longitude, mapsLink } = location;
  if (latitude != null && longitude != null) {
    const params = new URLSearchParams({ ll: `${latitude},${longitude}` });
    if (location.name?.trim()) params.set("q", location.name.trim());
    return `/map?${params}`;
  }
  if (mapsLink) return mapsLink;
  const address = location.address?.trim();
  return address ? `/map?${new URLSearchParams({ q: address })}` : null;
}

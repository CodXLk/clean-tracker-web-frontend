import { z } from "zod";

// Mirrors backend SitePublicPageService. `address` is left out when the site has none.
export const SafetySheetSchema = z.object({
  id: z.string().uuid(),
  chemicalName: z.string(),
  sizeBytes: z.number(),
  uploadedAt: z.string(),
});
export type SafetySheet = z.infer<typeof SafetySheetSchema>;

const PublicCleanerSchema = z.object({
  id: z.string().uuid(),
  firstName: z.string(),
  lastName: z.string(),
  hasPhoto: z.boolean(),
});
export type PublicCleaner = z.infer<typeof PublicCleanerSchema>;

/** What anyone who scans the site's QR code sees. */
export const SitePublicPageSchema = z.object({
  siteName: z.string(),
  siteType: z.string().nullish(),
  address: z.string().nullish(),
  cleaners: z.array(PublicCleanerSchema),
  /** Names of the certificates the site needs that every one of the cleaners holds. */
  certificates: z.array(z.string()).default([]),
  safetySheets: z.array(SafetySheetSchema),
});
export type SitePublicPage = z.infer<typeof SitePublicPageSchema>;

export const ManagedSitePageSchema = z.object({
  url: z.string(),
  enabled: z.boolean(),
  page: SitePublicPageSchema,
  /** Needed by the site but left off the page, and who has no verified, current copy. */
  missingCertificates: z.array(z.object({ name: z.string(), cleaners: z.array(z.string()) })).default([]),
});
export type ManagedSitePage = z.infer<typeof ManagedSitePageSchema>;

export const MAX_SHEET_BYTES = 20 * 1024 * 1024;

/** "Bleach_4%.pdf" → "Bleach 4%": a first name for the chemical, which can be changed afterwards. */
export function nameFromFile(fileName: string): string {
  const name = fileName.replace(/\.pdf$/i, "").replace(/[_\s]+/g, " ").trim();
  return name.slice(0, 150) || "Safety data sheet";
}

/** 1572864 → "1.5 MB". */
export function fileSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/** An address that only opens on the computer running the server, so a printed code would lead nowhere. */
export function isLocalAddress(url: string): boolean {
  return /^https?:\/\/(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(url);
}

// Server-only: reads the public folder from disk. Never import from a "use client" component.
import { INDUSTRIES } from "@/lib/constants/industries";
import { listPublicImages } from "./public-images";

const INDUSTRIES_DIR = "images/marketing/industries";

/**
 * Photo path for every industry, keyed by slug. A file named exactly after the slug wins (e.g. "education.jpg");
 * until one is added, the matching "-temp" photo from Primeway's own shoot is used ("education-temp.webp").
 */
export async function getIndustryPhotos(): Promise<Record<string, string | undefined>> {
    const images = await listPublicImages(INDUSTRIES_DIR);
    const find = (name: string) => images.find((image) => image.name.toLowerCase() === name)?.src;
    return Object.fromEntries(INDUSTRIES.map(({ slug }) => [slug, find(slug) ?? find(`${slug}-temp`)]));
}

// Server-only: reads the public folder from disk. Never import from a "use client" component.
import { SERVICES, type ServiceDefinition } from "@/lib/constants/marketing-services";
import { listPublicImages } from "./public-images";

/**
 * The one place service photos live: /public/images/marketing/home/slideshow. The home slider, /services and
 * every /services/[slug] page read from it, so replacing a file updates all three.
 *
 * Files play in name order (prefix 01-, 02-…). A file named after a service's display name or slug, or after
 * one of its `slides` (task names such as "Clinical Floor Disinfection"), belongs to that service.
 */
const SLIDESHOW_DIR = "images/marketing/home/slideshow";

export interface SlideshowPhoto {
    src: string;
    /** Card title: the matching slide or service name, otherwise a readable version of the file name. */
    title: string;
    description?: string;
    service?: ServiceDefinition;
    /** True when the file name is exactly the service name, which makes it that service's main photo. */
    exact: boolean;
}

/** "Floor Scrubbing, Strip & Seal" → "floor-scrubbing-strip-and-seal" (matches the service slugs, which spell out "and"). */
function slugify(value: string): string {
    return value
        .toLowerCase()
        .replace(/&/g, " and ")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

/** Exact matches win; otherwise the longest matching prefix, so "deep-cleaning" never shadows a longer key. */
function matchService(slug: string): { service?: ServiceDefinition; exact: boolean } {
    const keys = SERVICES.flatMap((service) => [service.slug, slugify(service.name)].map((key) => ({ service, key })));
    const exact = keys.find(({ key }) => slug === key);
    if (exact) return { service: exact.service, exact: true };
    const prefix = keys.sort((a, b) => b.key.length - a.key.length).find(({ key }) => slug.startsWith(`${key}-`));
    return { service: prefix?.service, exact: false };
}

export async function getSlideshowPhotos(): Promise<SlideshowPhoto[]> {
    const images = await listPublicImages(SLIDESHOW_DIR);
    return images.map(({ name, src }) => {
        const base = name.replace(/^\d+[\s._-]*/, "");
        const words = base.replace(/[_-]+/g, " ").trim();
        const caption = words ? words.charAt(0).toUpperCase() + words.slice(1) : "Our cleaning work";
        const slug = slugify(base);

        for (const service of SERVICES) {
            const slide = service.slides?.find((item) => slugify(item.name) === slug);
            if (slide) return { src, title: slide.name, description: slide.description, service, exact: false };
        }

        const { service, exact } = matchService(slug);
        return { src, title: service && exact ? service.name : caption, description: service?.shortDescription, service, exact };
    });
}

/** Photo path for every service, keyed by slug. */
export async function getServicePhotos(): Promise<Record<string, string>> {
    const photos = await getSlideshowPhotos();
    return Object.fromEntries(
        SERVICES.map((service) => {
            const own = photos.filter((photo) => photo.service?.slug === service.slug);
            const photo = own.find((p) => p.exact) ?? own[0];
            return [service.slug, photo?.src ?? service.fallbackPhoto];
        }),
    );
}

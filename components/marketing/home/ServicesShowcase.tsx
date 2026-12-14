import { readdir } from "node:fs/promises";
import path from "node:path";
import { Settings2 } from "lucide-react";
import { SectionTag } from "../SectionTag";
import { QuoteButton } from "../QuoteButton";
import { SERVICES, type ServiceDefinition } from "@/lib/constants/marketing-services";
import { ShowcaseSlider, type ShowcaseCard } from "./ShowcaseSlider";

/**
 * Drop photos into /public/images/marketing/home/slideshow — they play in file-name order
 * (prefix 01-, 02-… to control it) and the card title comes from the file name. A name that
 * starts with a service slug (e.g. "03-deep-cleaning-office.jpg") links to that service page.
 */
const SLIDESHOW_DIR = "images/marketing/home/slideshow";
const IMAGE_FILE = /\.(jpe?g|png|webp|avif)$/i;

/** Shown until real photos are added to the folder. */
const FALLBACK_ORDER = [
    "deep-cleaning",
    "regular-commercial-cleaning",
    "floor-scrubbing-strip-and-seal",
    "hospital-grade-disinfecting",
    "hygiene-services-and-consumables",
    "commercial-window-cleaning",
    "carpet-vacuum-cleaning",
] as const;

/** "Floor Scrubbing, Strip & Seal" → "floor-scrubbing-strip-and-seal" (matches the service slugs, which spell out "and"). */
function slugify(value: string): string {
    return value
        .toLowerCase()
        .replace(/&/g, " and ")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

/**
 * A file named after a service's slug or its display name (optionally followed by extra words) belongs to that
 * service. Exact matches win; otherwise the longest matching prefix, so "deep-cleaning" never shadows a longer key.
 */
function matchService(slug: string): { service: ServiceDefinition; exact: boolean } | undefined {
    const keys = SERVICES.flatMap((service) => [service.slug, slugify(service.name)].map((key) => ({ service, key })));
    const exact = keys.find(({ key }) => slug === key);
    if (exact) return { service: exact.service, exact: true };
    const prefix = keys.sort((a, b) => b.key.length - a.key.length).find(({ key }) => slug.startsWith(`${key}-`));
    return prefix && { service: prefix.service, exact: false };
}

function cardFromFile(file: string): ShowcaseCard {
    const base = file.replace(/\.[^.]+$/, "").replace(/^\d+[\s._-]*/, "");
    const match = matchService(slugify(base));
    const words = base.replace(/[_-]+/g, " ").trim();
    const caption = words ? words.charAt(0).toUpperCase() + words.slice(1) : "Our cleaning work";

    return {
        src: `/${SLIDESHOW_DIR}/${encodeURIComponent(file)}`,
        title: match?.exact ? match.service.name : caption,
        description: match?.service.shortDescription,
        href: match ? `/services/${match.service.slug}` : "/services",
    };
}

async function getShowcaseCards(): Promise<ShowcaseCard[]> {
    try {
        const files = await readdir(path.join(process.cwd(), "public", SLIDESHOW_DIR));
        const cards = files
            .filter((file) => IMAGE_FILE.test(file))
            .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" }))
            .map(cardFromFile);
        if (cards.length > 0) return cards;
    } catch {
        // Folder missing — fall through to the service photos.
    }

    return FALLBACK_ORDER.map((slug) => SERVICES.find((s) => s.slug === slug)!)
        .filter((service) => service.photo)
        .map((service) => ({
            src: service.photo!,
            title: service.name,
            description: service.shortDescription,
            href: `/services/${service.slug}`,
        }));
}

export async function ServicesShowcase() {
    const cards = await getShowcaseCards();

    return (
        <section aria-labelledby="services-showcase-heading" className="relative overflow-hidden bg-white py-20 lg:py-28">
            <div aria-hidden="true" className="absolute -top-40 -right-40 size-[520px] rounded-full bg-brand-2/10 blur-[140px]" />

            <div className="relative mx-auto max-w-[1368px] px-5 sm:px-8">
                <div className="flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-end">
                    <div className="flex max-w-2xl flex-col gap-4" data-reveal>
                        <SectionTag>Our Specialised Services</SectionTag>
                        <h2 id="services-showcase-heading" className="text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
                            Commercial Cleaning &amp; Property <span className="text-brand-2">Maintenance</span> Solutions
                        </h2>
                        <p className="text-body-2">
                            Scheduled and specialist cleaning programs for offices, healthcare, education, retail and
                            industrial facilities — scoped to your site, your hours and your compliance needs.
                        </p>
                    </div>
                    <div data-reveal>
                        <QuoteButton href="/contact" icon={Settings2}>
                            Request a Free Quote
                        </QuoteButton>
                    </div>
                </div>

                <div className="mt-12" data-reveal>
                    <ShowcaseSlider cards={cards} />
                </div>
            </div>
        </section>
    );
}

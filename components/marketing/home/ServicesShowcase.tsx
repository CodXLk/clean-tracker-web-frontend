import { Settings2 } from "lucide-react";
import { SectionTag } from "../SectionTag";
import { QuoteButton } from "../QuoteButton";
import { SERVICES } from "@/lib/constants/marketing-services";
import { getSlideshowPhotos } from "@/lib/marketing/service-photos";
import { ShowcaseSlider, type ShowcaseCard } from "./ShowcaseSlider";

/** One card per photo in the slideshow folder; falls back to one card per service while the folder is empty. */
async function getShowcaseCards(): Promise<ShowcaseCard[]> {
    const photos = await getSlideshowPhotos();
    if (photos.length === 0) {
        return SERVICES.map((service) => ({
            src: service.fallbackPhoto,
            title: service.name,
            description: service.shortDescription,
            href: `/services/${service.slug}`,
        }));
    }

    return photos.map(({ src, caption, service, exact }) => ({
        src,
        title: service && exact ? service.name : caption,
        description: service?.shortDescription,
        href: service ? `/services/${service.slug}` : "/services",
        focus: service?.photoFocus,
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

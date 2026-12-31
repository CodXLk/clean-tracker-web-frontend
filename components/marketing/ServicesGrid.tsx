import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Check } from "lucide-react";
import { SERVICES, type ServiceDefinition } from "@/lib/constants/marketing-services";
import { getServicePhotos } from "@/lib/marketing/service-photos";
import { cn } from "@/lib/utils/cn";
import { revealDelay } from "./reveal";

interface CardLayout {
    /** Columns taken in the 2-column (tablet) / 12-column (desktop) grid. */
    span: string;
    /** Photo frame — chosen to suit each photo's own shape so people are never cut off. */
    frame: string;
    sizes: string;
}

const PORTRAIT: CardLayout = {
    span: "lg:col-span-4",
    frame: "aspect-[4/5]",
    sizes: "(min-width: 1368px) 420px, (min-width: 1024px) 31vw, (min-width: 640px) 46vw, 92vw",
};
const LANDSCAPE: CardLayout = {
    span: "lg:col-span-6",
    frame: "aspect-[3/2]",
    sizes: "(min-width: 1368px) 640px, (min-width: 640px) 47vw, 92vw",
};

/** Rows of 2 + 3 + 2 + 2 on desktop. A service without an entry uses the portrait card. */
const LAYOUTS: Record<string, CardLayout> = {
    "regular-commercial-cleaning": {
        span: "sm:col-span-2 lg:col-span-7",
        frame: "aspect-[3/2] sm:aspect-[16/9] lg:aspect-auto lg:h-[440px]",
        sizes: "(min-width: 1368px) 750px, (min-width: 1024px) 56vw, 94vw",
    },
    "pressure-cleaning-and-building-soft-washes": {
        span: "lg:col-span-5",
        frame: "aspect-square sm:aspect-[4/5] lg:aspect-auto lg:h-[440px]",
        sizes: "(min-width: 1368px) 530px, (min-width: 1024px) 40vw, (min-width: 640px) 46vw, 92vw",
    },
    "deep-cleaning": LANDSCAPE,
    "hygiene-services-and-consumables": LANDSCAPE,
    "medical-centre-cleaning": LANDSCAPE,
    "childcare-centre-cleaning": LANDSCAPE,
};

/** Every service as a photo + content card. Photos come from the home slideshow folder. */
export async function ServicesGrid() {
    const photos = await getServicePhotos();

    return (
        <section aria-label="Our services" className="mx-auto max-w-[1368px] px-5 py-16 sm:px-8 lg:py-24">
            <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-12 lg:gap-6">
                {SERVICES.map((service, i) => {
                    const layout = LAYOUTS[service.slug] ?? PORTRAIT;
                    return (
                        <li key={service.slug} className={layout.span} data-reveal style={revealDelay((i % 3) * 100)}>
                            <ServiceCard service={service} photo={photos[service.slug]} layout={layout} />
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}

function ServiceCard({ service, photo, layout }: { service: ServiceDefinition; photo: string; layout: CardLayout }) {
    const Icon = service.icon;

    return (
        <Link
            href={`/services/${service.slug}`}
            className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-white transition-[border-color,box-shadow,translate] duration-500 hover:-translate-y-1.5 hover:border-brand-2/50 hover:shadow-[0_32px_60px_-32px_rgba(46,46,46,0.5)] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-2"
        >
            <div className={cn("relative w-full shrink-0 overflow-hidden bg-surface-muted", layout.frame)}>
                <Image
                    src={photo}
                    alt={`${service.name} — Primeway Property Services`}
                    fill
                    sizes={layout.sizes}
                    className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-105"
                    style={{ objectPosition: service.photoFocus }}
                />
                <span className="absolute bottom-4 left-4 flex size-12 items-center justify-center rounded-2xl bg-white text-brand-2 shadow-lg transition-colors duration-500 group-hover:bg-brand-2 group-hover:text-white">
                    <Icon size={22} aria-hidden="true" />
                </span>
            </div>

            <div className="flex flex-1 flex-col gap-4 p-6 sm:p-7">
                <div className="flex items-start justify-between gap-4">
                    <h2 className="text-xl font-semibold tracking-tight text-balance text-ink sm:text-2xl">{service.name}</h2>
                    <span
                        aria-hidden="true"
                        className="flex size-9 shrink-0 items-center justify-center rounded-full border border-line-2 text-ink transition-all duration-500 group-hover:rotate-45 group-hover:border-brand-2 group-hover:bg-brand-2 group-hover:text-white"
                    >
                        <ArrowUpRight size={16} />
                    </span>
                </div>
                <p className="text-sm leading-relaxed text-body-2">{service.shortDescription}</p>
                <ul className="mt-auto flex flex-col gap-2 border-t border-line pt-4">
                    {service.included.slice(0, 3).map((item) => (
                        <li key={item} className="flex items-start gap-2 text-sm text-ink">
                            <Check size={16} className="mt-0.5 shrink-0 text-brand-2" aria-hidden="true" />
                            {item}
                        </li>
                    ))}
                </ul>
            </div>
        </Link>
    );
}

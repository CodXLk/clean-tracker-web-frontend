import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ArrowUpRight, Check, Phone } from "lucide-react";
import { Navbar } from "@/components/marketing/Navbar";
import { Footer } from "@/components/marketing/Footer";
import { Breadcrumbs } from "@/components/marketing/Breadcrumbs";
import { FaqAccordion } from "@/components/marketing/FaqAccordion";
import { QuoteButton } from "@/components/marketing/QuoteButton";
import { SectionTag } from "@/components/marketing/SectionTag";
import { JsonLd } from "@/components/marketing/JsonLd";
import { revealDelay } from "@/components/marketing/reveal";
import { BUSINESS } from "@/lib/constants/business";
import { SERVICES, getServiceBySlug, type ServiceDefinition } from "@/lib/constants/marketing-services";
import { getServicePhotos } from "@/lib/marketing/service-photos";
import { cn } from "@/lib/utils/cn";

interface Props {
    params: Promise<{ slug: string }>;
}

/** The hero frame follows the photo's own shape, so portrait photos are shown whole instead of cut to a banner. */
const HERO_FRAME: Record<ServiceDefinition["photoShape"], string> = {
    landscape: "aspect-[3/2]",
    portrait: "aspect-[4/5] lg:max-w-[500px]",
    square: "aspect-square lg:max-w-[560px]",
};

export function generateStaticParams() {
    return SERVICES.map((service) => ({ slug: service.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    const service = getServiceBySlug(slug);
    if (!service) return {};

    return {
        title: `${service.name} in Australia`,
        description: service.metaDescription,
        alternates: { canonical: `/services/${service.slug}` },
    };
}

export default async function ServiceDetailPage({ params }: Props) {
    const { slug } = await params;
    const service = getServiceBySlug(slug);
    if (!service) notFound();

    const photos = await getServicePhotos();
    const photo = photos[service.slug];
    const position = SERVICES.indexOf(service);
    const otherServices = [1, 2, 3].map((offset) => SERVICES[(position + offset) % SERVICES.length]);
    const Icon = service.icon;

    return (
        <>
            <JsonLd
                data={{
                    "@context": "https://schema.org",
                    "@type": "Service",
                    serviceType: service.name,
                    name: service.name,
                    description: service.metaDescription,
                    image: `${BUSINESS.siteUrl}${photo}`,
                    url: `${BUSINESS.siteUrl}/services/${service.slug}`,
                    areaServed: BUSINESS.serviceArea,
                    provider: { "@type": "LocalBusiness", name: BUSINESS.name, telephone: BUSINESS.phone },
                }}
            />
            <JsonLd
                data={{
                    "@context": "https://schema.org",
                    "@type": "FAQPage",
                    mainEntity: service.faqs.map((item) => ({
                        "@type": "Question",
                        name: item.question,
                        acceptedAnswer: { "@type": "Answer", text: item.answer },
                    })),
                }}
            />
            <Navbar />
            <main>
                <section className="relative overflow-hidden border-b border-line bg-surface-muted">
                    <div aria-hidden="true" className="absolute -top-40 -right-32 size-[480px] rounded-full bg-brand-2/15 blur-[130px]" />
                    <div className="relative mx-auto max-w-[1368px] px-5 py-10 sm:px-8 sm:py-14">
                        <Breadcrumbs
                            items={[
                                { label: "Our Services", href: "/services" },
                                { label: service.name, href: `/services/${service.slug}` },
                            ]}
                        />
                        <div className="mt-8 grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-16">
                            <div className="flex flex-col gap-6">
                                <span className="flex size-14 items-center justify-center rounded-2xl bg-brand-2 text-white shadow-[0_14px_30px_-12px_rgba(240,133,25,0.8)]">
                                    <Icon size={26} aria-hidden="true" />
                                </span>
                                <h1 className="text-4xl leading-[1.08] font-semibold tracking-tight text-balance text-ink sm:text-5xl xl:text-6xl">
                                    {service.name} <span className="text-brand-2">in {BUSINESS.serviceArea}</span>
                                </h1>
                                <p className="max-w-xl text-body-2 sm:text-lg">{service.description}</p>
                                <div className="flex flex-wrap items-center gap-3">
                                    <QuoteButton icon={ArrowRight}>Request a Free Quote</QuoteButton>
                                    <a
                                        href={BUSINESS.phoneHref}
                                        className="inline-flex h-12 items-center gap-2 rounded-full border border-line-2 bg-white px-5 text-sm font-medium text-ink transition-colors hover:border-brand-2 hover:text-brand-2"
                                    >
                                        <Phone size={16} aria-hidden="true" />
                                        {BUSINESS.phone}
                                    </a>
                                </div>
                            </div>

                            <div
                                className={cn(
                                    "relative mx-auto w-full max-w-xl overflow-hidden rounded-3xl bg-line shadow-[0_40px_80px_-40px_rgba(46,46,46,0.6)] lg:mr-0 lg:max-w-none",
                                    HERO_FRAME[service.photoShape],
                                )}
                            >
                                <Image
                                    src={photo}
                                    alt={`${service.name} — Primeway Property Services`}
                                    fill
                                    priority
                                    sizes="(min-width: 1368px) 620px, (min-width: 1024px) 46vw, (min-width: 640px) 576px, 92vw"
                                    className="object-cover"
                                    style={{ objectPosition: service.photoFocus }}
                                />
                            </div>
                        </div>
                    </div>
                </section>

                <section className="mx-auto max-w-[1368px] px-5 py-16 sm:px-8 lg:py-24">
                    <div className="grid gap-12 lg:grid-cols-[1fr_340px] lg:gap-16">
                        <div className="flex min-w-0 flex-col gap-14">
                            <div data-reveal>
                                <SectionTag>Overview</SectionTag>
                                <h2 className="mt-4 text-2xl font-semibold tracking-tight text-ink sm:text-4xl">What to Expect</h2>
                                {service.overview.map((paragraph) => (
                                    <p key={paragraph.slice(0, 40)} className="mt-5 max-w-3xl leading-relaxed text-body-2">
                                        {paragraph}
                                    </p>
                                ))}
                            </div>

                            <div data-reveal>
                                <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">What&rsquo;s Included</h2>
                                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                                    {service.included.map((item) => (
                                        <li key={item} className="flex items-start gap-3 rounded-2xl border border-line bg-white p-4 text-ink">
                                            <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-2/10 text-brand-2">
                                                <Check size={14} aria-hidden="true" />
                                            </span>
                                            {item}
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div>
                                <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl" data-reveal>
                                    Why It Matters
                                </h2>
                                <ul className="mt-6 grid gap-6 sm:grid-cols-3">
                                    {service.benefits.map((benefit, i) => (
                                        <li key={benefit.title} className="border-t-2 border-brand-2 pt-4" data-reveal style={revealDelay(i * 100)}>
                                            <h3 className="text-lg font-semibold text-ink">{benefit.title}</h3>
                                            <p className="mt-2 text-sm leading-relaxed text-body-2">{benefit.description}</p>
                                        </li>
                                    ))}
                                </ul>
                            </div>

                            <div data-reveal>
                                <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">Common Questions</h2>
                                <div className="mt-6">
                                    <FaqAccordion items={service.faqs} />
                                </div>
                            </div>
                        </div>

                        <aside className="flex flex-col gap-6 lg:sticky lg:top-28 lg:self-start">
                            <div className="flex flex-col gap-4 rounded-3xl bg-ink p-7 text-white">
                                <h2 className="text-2xl font-semibold tracking-tight">Get a tailored quote</h2>
                                <p className="text-sm leading-relaxed text-white/75">
                                    Tell us about your site and schedule. We&rsquo;ll recommend a plan and assign a vetted crew,
                                    backed by regular quality audits.
                                </p>
                                <QuoteButton icon={ArrowRight} className="w-full justify-between">
                                    Request a Free Quote
                                </QuoteButton>
                                <a
                                    href={BUSINESS.phoneHref}
                                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/25 text-sm font-medium transition-colors hover:bg-white hover:text-ink"
                                >
                                    <Phone size={16} aria-hidden="true" />
                                    Call {BUSINESS.phone}
                                </a>
                            </div>
                            <div className="rounded-3xl border border-line bg-white p-7">
                                <h2 className="text-lg font-semibold text-ink">Ideal for</h2>
                                <ul className="mt-4 flex flex-wrap gap-2">
                                    {service.idealFor.map((item) => (
                                        <li key={item} className="rounded-full bg-surface-muted px-3.5 py-1.5 text-sm text-ink">
                                            {item}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </aside>
                    </div>
                </section>

                <section aria-labelledby="other-services-heading" className="border-t border-line bg-white">
                    <div className="mx-auto max-w-[1368px] px-5 py-16 sm:px-8 lg:py-20">
                        <div className="flex flex-wrap items-end justify-between gap-4">
                            <h2 id="other-services-heading" className="text-2xl font-semibold tracking-tight text-ink sm:text-4xl">
                                Explore Other Services
                            </h2>
                            <Link href="/services" className="group inline-flex items-center gap-1.5 py-1 text-sm font-medium text-ink hover:text-brand-2">
                                View all services
                                <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
                            </Link>
                        </div>
                        <ul className="mt-8 grid gap-4 md:grid-cols-3 md:gap-5">
                            {otherServices.map((other, i) => (
                                <li key={other.slug} data-reveal style={revealDelay(i * 100)}>
                                    <Link
                                        href={`/services/${other.slug}`}
                                        className="group flex h-full items-center gap-4 overflow-hidden rounded-2xl border border-line bg-white p-3 transition-[border-color,box-shadow] duration-500 hover:border-brand-2/50 hover:shadow-[0_24px_48px_-28px_rgba(46,46,46,0.45)] md:flex-col md:items-stretch"
                                    >
                                        <span className="relative size-24 shrink-0 overflow-hidden rounded-xl bg-surface-muted md:aspect-[4/3] md:size-auto">
                                            <Image
                                                src={photos[other.slug]}
                                                alt=""
                                                fill
                                                sizes="(min-width: 768px) 32vw, 96px"
                                                className="object-cover transition-transform duration-700 group-hover:scale-105"
                                                style={{ objectPosition: other.photoFocus }}
                                            />
                                        </span>
                                        <span className="flex flex-1 items-center justify-between gap-3 md:px-2 md:pb-2">
                                            <span className="font-semibold text-ink transition-colors group-hover:text-brand-2">{other.name}</span>
                                            <ArrowUpRight size={18} className="shrink-0 text-brand-2" aria-hidden="true" />
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>
            </main>
            <Footer />
        </>
    );
}

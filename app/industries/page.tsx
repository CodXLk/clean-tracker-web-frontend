import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CalendarClock, Check, ClipboardCheck, Phone, ShieldCheck, UserCheck } from "lucide-react";
import { SectionTag } from "@/components/marketing/SectionTag";
import { Navbar } from "@/components/marketing/Navbar";
import { Footer } from "@/components/marketing/Footer";
import { JsonLd } from "@/components/marketing/JsonLd";
import { QuoteButton } from "@/components/marketing/QuoteButton";
import { revealDelay } from "@/components/marketing/reveal";
import { ComplianceCta } from "@/components/marketing/home/ComplianceCta";
import { INDUSTRIES, type Industry } from "@/lib/constants/industries";
import { getServiceBySlug } from "@/lib/constants/marketing-services";
import { BUSINESS } from "@/lib/constants/business";
import { getIndustryPhotos } from "@/lib/marketing/industry-photos";
import heroPhoto from "@/public/images/marketing/industries/industries-hero.webp";
import teamPhoto from "@/public/images/marketing/industries/industries-team.webp";

export const metadata: Metadata = {
    title: "Industries We Serve",
    description:
        "Commercial cleaning for offices, medical centres, childcare, education, logistics, retail, aged care and more across Australia, planned around each sector's needs.",
    alternates: { canonical: "/industries" },
};

const STANDARDS = [
    {
        icon: UserCheck,
        title: "Vetted for your site",
        description: "Police Checks, Working with Children Checks and VEVO work rights are verified before anyone starts.",
    },
    {
        icon: CalendarClock,
        title: "Planned around your hours",
        description: "Shifts, school terms, trading hours or shutdowns: we schedule visits around how your site runs.",
    },
    {
        icon: ShieldCheck,
        title: "Safe work practices",
        description: "Site inductions, safe work procedures and current Safety Data Sheets apply at every location.",
    },
    {
        icon: ClipboardCheck,
        title: "Checked and recorded",
        description: "Supervisor audits and digital inspections confirm that the agreed standard is being met.",
    },
] as const;

export default async function IndustriesPage() {
    const photos = await getIndustryPhotos();

    return (
        <>
            <JsonLd
                data={{
                    "@context": "https://schema.org",
                    "@type": "ItemList",
                    name: "Industries served by Primeway Property Services",
                    itemListElement: INDUSTRIES.map((industry, i) => ({
                        "@type": "ListItem",
                        position: i + 1,
                        name: industry.name,
                        url: `${BUSINESS.siteUrl}/industries#${industry.slug}`,
                    })),
                }}
            />
            <Navbar />
            <main>
                <section className="relative overflow-hidden border-b border-line bg-surface-muted">
                    <div aria-hidden="true" className="absolute -top-40 -right-32 size-[480px] rounded-full bg-brand-2/15 blur-[130px]" />
                    <div className="relative mx-auto grid max-w-[1368px] gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-2 lg:items-center lg:gap-16 lg:py-20">
                        <div className="flex flex-col gap-6">
                            <SectionTag>Industries We Serve</SectionTag>
                            <h1 className="text-4xl leading-[1.08] font-semibold tracking-tight text-balance text-ink sm:text-5xl xl:text-6xl">
                                Cleaning Built Around <span className="text-brand-2">Your Industry</span>
                            </h1>
                            <p className="max-w-xl text-body-2 sm:text-lg">
                                A clinic, a warehouse and a classroom don&rsquo;t need the same clean. We plan each program
                                around the risks, hours and standards of your sector, anywhere in {BUSINESS.serviceArea}.
                            </p>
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
                        <div className="relative aspect-[3/2] overflow-hidden rounded-3xl bg-line shadow-[0_40px_80px_-40px_rgba(46,46,46,0.6)]">
                            <Image
                                src={heroPhoto}
                                alt="Primeway cleaners mopping, wiping desks and vacuuming an open-plan workplace"
                                fill
                                priority
                                placeholder="blur"
                                sizes="(min-width: 1368px) 620px, (min-width: 1024px) 46vw, 92vw"
                                className="object-cover"
                            />
                        </div>
                    </div>

                    <nav aria-label="Jump to an industry" className="relative mx-auto max-w-[1368px] pb-10 sm:px-8 lg:pb-12">
                        <ul className="flex gap-2 overflow-x-auto px-5 pb-1 [-ms-overflow-style:none] [scrollbar-width:none] sm:flex-wrap sm:px-0 lg:grid lg:grid-cols-4 xl:grid-cols-6 [&::-webkit-scrollbar]:hidden">
                            {INDUSTRIES.map(({ slug, name, icon: Icon }) => (
                                <li key={slug} className="shrink-0">
                                    <a
                                        href={`#${slug}`}
                                        className="inline-flex h-11 items-center gap-2 rounded-full border border-line-2 bg-white px-4 text-sm font-medium whitespace-nowrap text-ink lg:w-full lg:justify-center lg:gap-1.5 lg:px-2 lg:text-[13px] transition-colors hover:border-brand-2 hover:text-brand-2"
                                    >
                                        <Icon size={16} className="shrink-0 text-brand-2" aria-hidden="true" />
                                        {name}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </nav>
                </section>

                <section aria-labelledby="sectors-heading" className="mx-auto max-w-[1368px] px-5 py-16 sm:px-8 lg:py-24">
                    <div className="flex max-w-2xl flex-col gap-4" data-reveal>
                        <h2 id="sectors-heading" className="text-3xl font-semibold tracking-tight text-balance text-ink sm:text-5xl">
                            What Matters in <span className="text-brand-2">Each Sector</span>
                        </h2>
                        <p className="text-body-2">
                            Every site is different, so these are starting points. We confirm the final scope with you after
                            reviewing your facility.
                        </p>
                    </div>

                    {/* 12 sectors fill both the 2- and 3-column grids evenly; the quote card then takes a full row. */}
                    <ul className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
                        {INDUSTRIES.map((industry, i) => (
                            <li key={industry.slug} id={industry.slug} className="scroll-mt-28" data-reveal style={revealDelay((i % 3) * 100)}>
                                <IndustryCard industry={industry} photo={photos[industry.slug]} />
                            </li>
                        ))}
                        <li className="sm:col-span-2 lg:col-span-3" data-reveal>
                            <div className="relative flex h-full flex-col justify-between gap-10 overflow-hidden rounded-3xl bg-ink p-7 text-white sm:p-10 lg:min-h-[360px]">
                                <div className="absolute inset-y-0 right-0 hidden w-[48%] lg:block">
                                    <Image
                                        src={teamPhoto}
                                        alt="Primeway cleaners preparing their equipment"
                                        fill
                                        placeholder="blur"
                                        sizes="(min-width: 1368px) 630px, 46vw"
                                        className="object-cover object-[50%_16%]"
                                    />
                                    <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-ink via-transparent via-45% to-transparent" />
                                </div>
                                <div className="relative max-w-lg lg:max-w-[46%]">
                                    <h3 className="text-2xl font-semibold tracking-tight text-balance sm:text-4xl">Don&rsquo;t see your industry?</h3>
                                    <p className="mt-4 text-white/75">
                                        Tell us about your site, its hours and any standards you need to meet. We&rsquo;ll let you
                                        know how we can help and recommend a plan.
                                    </p>
                                </div>
                                <div className="relative flex flex-wrap items-center gap-3 lg:max-w-[46%]">
                                    <QuoteButton icon={ArrowRight}>Talk to Our Team</QuoteButton>
                                    <Link
                                        href="/services"
                                        className="inline-flex h-12 items-center rounded-full border border-white/25 px-5 text-sm font-medium transition-colors hover:bg-white hover:text-ink"
                                    >
                                        View our services
                                    </Link>
                                </div>
                            </div>
                        </li>
                    </ul>
                </section>

                <section aria-labelledby="standards-heading" className="border-t border-line bg-white">
                    <div className="mx-auto grid max-w-[1368px] gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[380px_1fr] lg:gap-20 lg:py-24">
                        <div className="flex flex-col gap-4" data-reveal="left">
                            <h2 id="standards-heading" className="text-3xl font-semibold tracking-tight text-balance text-ink sm:text-5xl">
                                The Same Standard, <span className="text-brand-2">Every Site</span>
                            </h2>
                            <p className="text-body-2">The scope changes from one industry to the next. These things don&rsquo;t.</p>
                            <Link href="/compliance" className="group inline-flex w-fit items-center gap-1.5 py-1 text-sm font-medium text-ink hover:text-brand-2">
                                See our compliance details
                                <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
                            </Link>
                        </div>
                        <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
                            {STANDARDS.map(({ icon: Icon, title, description }, i) => (
                                <li key={title} className="flex gap-4" data-reveal style={revealDelay(i * 90)}>
                                    <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-2/10 text-brand-2">
                                        <Icon size={22} aria-hidden="true" />
                                    </span>
                                    <div>
                                        <h3 className="text-lg font-semibold text-ink">{title}</h3>
                                        <p className="mt-1.5 text-sm leading-relaxed text-body-2">{description}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                <ComplianceCta />
            </main>
            <Footer />
        </>
    );
}

function IndustryCard({ industry, photo }: { industry: Industry; photo?: string }) {
    const Icon = industry.icon;
    const services = industry.services.map(getServiceBySlug).filter((service) => service !== undefined);

    return (
        <article className="group flex h-full flex-col overflow-hidden rounded-3xl border border-line bg-white transition-[border-color,box-shadow] duration-500 hover:border-brand-2/50 hover:shadow-[0_32px_60px_-32px_rgba(46,46,46,0.45)]">
            <div className="relative aspect-[3/2] overflow-hidden bg-ink">
                {photo && (
                    // Decorative: photos show Primeway's work in general, not a specific site in this sector.
                    <Image
                        src={photo}
                        alt=""
                        fill
                        sizes="(min-width: 1368px) 420px, (min-width: 1024px) 31vw, (min-width: 640px) 46vw, 92vw"
                        className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-105"
                    />
                )}
                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 flex items-center gap-3 p-5">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-2 text-white">
                        <Icon size={20} aria-hidden="true" />
                    </span>
                    <h3 className="text-2xl font-semibold tracking-tight text-white">{industry.name}</h3>
                </div>
            </div>

            <div className="flex flex-1 flex-col gap-5 p-6">
                <p className="text-sm leading-relaxed text-body-2">{industry.description}</p>
                <ul className="flex flex-col gap-2">
                    {industry.priorities.map((item) => (
                        <li key={item} className="flex items-start gap-2 text-sm text-ink">
                            <Check size={16} className="mt-0.5 shrink-0 text-brand-2" aria-hidden="true" />
                            {item}
                        </li>
                    ))}
                </ul>
                <div className="mt-auto border-t border-line pt-4">
                    <p className="text-xs text-body-2">Popular services</p>
                    <ul className="mt-2 flex flex-wrap gap-2">
                        {services.map((service) => (
                            <li key={service.slug}>
                                <Link
                                    href={`/services/${service.slug}`}
                                    className="inline-flex min-h-8 items-center rounded-full bg-surface-muted px-3 py-1 text-xs font-medium text-ink transition-colors hover:bg-brand-2 hover:text-white"
                                >
                                    {service.name}
                                </Link>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>
        </article>
    );
}

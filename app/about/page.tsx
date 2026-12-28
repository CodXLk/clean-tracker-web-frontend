import type { Metadata } from "next";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import {
    ArrowRight,
    ArrowUpRight,
    BadgeCheck,
    CalendarClock,
    ClipboardCheck,
    Eye,
    HardHat,
    Headset,
    Landmark,
    Leaf,
    Phone,
    ShieldCheck,
    Target,
    Users,
} from "lucide-react";
import { Navbar } from "@/components/marketing/Navbar";
import { Footer } from "@/components/marketing/Footer";
import { JsonLd } from "@/components/marketing/JsonLd";
import { SectionTag } from "@/components/marketing/SectionTag";
import { QuoteButton } from "@/components/marketing/QuoteButton";
import { revealDelay } from "@/components/marketing/reveal";
import { ComplianceCta } from "@/components/marketing/home/ComplianceCta";
import { BUSINESS } from "@/lib/constants/business";
import { cn } from "@/lib/utils/cn";
// Imported (not referenced by path) so replacing a file under the same name is never hidden by the image cache.
import teamPhoto from "@/public/images/marketing/about/primeway-team-on-site.webp";
import equipmentPhoto from "@/public/images/marketing/about/team-with-cleaning-equipment.webp";
import moppingPhoto from "@/public/images/marketing/about/mopping-office-hard-floor.webp";
import floorCarePhoto from "@/public/images/marketing/about/floor-care-with-wet-floor-signage.webp";
import kitchenPhoto from "@/public/images/marketing/about/office-kitchen-cleaning.webp";
import boardroomPhoto from "@/public/images/marketing/about/boardroom-table-cleaning.webp";
import glassDoorPhoto from "@/public/images/marketing/about/glass-door-cleaning.webp";
import pressurePhoto from "@/public/images/marketing/about/car-park-pressure-washing.webp";

export const metadata: Metadata = {
    title: "About Us",
    description:
        "Meet Primeway Property Services, a commercial cleaning company serving Australian workplaces since 2015 with police-checked teams and $20M public liability cover.",
    alternates: { canonical: "/about" },
};

const FACTS = [
    { icon: CalendarClock, value: `Since ${BUSINESS.foundedYear}`, label: `Cleaning workplaces across ${BUSINESS.serviceArea}` },
    { icon: BadgeCheck, value: "$20 million", label: "Public liability insurance" },
    { icon: ShieldCheck, value: "100% vetted", label: "Police, WWCC and VEVO checks" },
    { icon: Landmark, value: "Licensed", label: "Victorian Labour Hire Licence" },
] as const;

const VALUES = [
    { icon: Users, title: "People first", description: "We train, equip and respect our cleaners, because good work comes from people who are looked after." },
    { icon: HardHat, title: "Safety without shortcuts", description: "Inductions, signage and safe work procedures are part of every job, not an extra." },
    { icon: ClipboardCheck, title: "Consistency you can check", description: "Regular audits and digital inspections show you the standard is being met." },
    { icon: Leaf, title: "Care for the environment", description: "We choose eco-friendly products and methods wherever they suit the task." },
] as const;

const GALLERY: { photo: StaticImageData; alt: string; title: string; href: string; className: string; sizes: string }[] = [
    {
        photo: boardroomPhoto,
        alt: "Two Primeway cleaners wiping a boardroom table and vacuuming around the chairs",
        title: "Offices and meeting rooms",
        href: "/services/regular-commercial-cleaning",
        className: "sm:col-span-2 lg:col-span-7",
        sizes: "(min-width: 1368px) 750px, (min-width: 1024px) 57vw, 92vw",
    },
    {
        photo: glassDoorPhoto,
        alt: "Primeway cleaner wiping a glass entry door",
        title: "Glass and entryways",
        href: "/services/commercial-window-cleaning",
        className: "lg:col-span-5",
        sizes: "(min-width: 1368px) 530px, (min-width: 1024px) 40vw, (min-width: 640px) 46vw, 92vw",
    },
    {
        photo: pressurePhoto,
        alt: "Cleaners in high-visibility clothing pressure washing a car park",
        title: "Exteriors and car parks",
        href: "/services/pressure-cleaning-and-building-soft-washes",
        className: "lg:col-span-5",
        sizes: "(min-width: 1368px) 530px, (min-width: 1024px) 40vw, (min-width: 640px) 46vw, 92vw",
    },
    {
        photo: kitchenPhoto,
        alt: "Two Primeway cleaners cleaning an office kitchen",
        title: "Kitchens and breakrooms",
        href: "/services/hygiene-services-and-consumables",
        className: "sm:col-span-2 lg:col-span-7",
        sizes: "(min-width: 1368px) 750px, (min-width: 1024px) 57vw, 92vw",
    },
];

/** What happens around the cleaners. Functions, not named people or job titles. */
const SUPPORT = [
    { icon: CalendarClock, title: "Scheduling", description: "Visits are planned around your hours, with a consistent crew assigned to your site." },
    { icon: Users, title: "Training and equipment", description: "Cleaners are inducted, trained in safe chemical use and given commercial-grade equipment." },
    { icon: ClipboardCheck, title: "Quality control", description: "Supervisors audit the work and follow up anything that needs attention." },
    { icon: Headset, title: "Client support", description: "One point of contact for questions, changes and service requests." },
] as const;

export default function AboutPage() {
    return (
        <>
            <JsonLd
                data={{
                    "@context": "https://schema.org",
                    "@type": "AboutPage",
                    name: `About ${BUSINESS.name}`,
                    url: `${BUSINESS.siteUrl}/about`,
                    about: { "@id": `${BUSINESS.siteUrl}/#business` },
                }}
            />
            <Navbar />
            <main>
                <section className="relative overflow-hidden bg-surface-muted">
                    <div aria-hidden="true" className="absolute -top-40 -right-32 size-[480px] rounded-full bg-brand-2/15 blur-[130px]" />
                    <div className="relative mx-auto grid max-w-[1368px] gap-10 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1fr_1.15fr] lg:items-center lg:gap-14 lg:py-20">
                        <div className="flex flex-col gap-6">
                            <SectionTag>About Us</SectionTag>
                            <h1 className="text-4xl leading-[1.08] font-semibold tracking-tight text-balance text-ink sm:text-5xl xl:text-6xl">
                                The People Behind <span className="text-brand-2">Cleaner Workplaces</span>
                            </h1>
                            <p className="max-w-xl text-body-2 sm:text-lg">
                                {BUSINESS.name} is a commercial cleaning company with trained, uniformed teams who take pride in
                                getting the details right, on every visit.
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
                                src={teamPhoto}
                                alt="Smiling Primeway Property Services cleaners in green uniforms, one carrying a backpack vacuum"
                                fill
                                priority
                                placeholder="blur"
                                sizes="(min-width: 1368px) 690px, (min-width: 1024px) 51vw, 92vw"
                                className="object-cover"
                            />
                        </div>
                    </div>
                </section>

                <section aria-label="Primeway at a glance" className="border-y border-line bg-white">
                    <ul className="mx-auto grid max-w-[1368px] grid-cols-2 gap-x-6 gap-y-8 px-5 py-10 sm:px-8 lg:grid-cols-4 lg:py-12">
                        {FACTS.map(({ icon: Icon, value, label }) => (
                            <li key={value} className="flex flex-col gap-3 sm:flex-row sm:gap-4">
                                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-brand-2/10 text-brand-2">
                                    <Icon size={20} aria-hidden="true" />
                                </span>
                                <div>
                                    <p className="text-lg font-semibold tracking-tight text-ink sm:text-xl">{value}</p>
                                    <p className="mt-0.5 text-sm text-body-2">{label}</p>
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>

                <section aria-labelledby="story-heading" className="mx-auto max-w-[1368px] px-5 py-16 sm:px-8 lg:py-28">
                    <div className="grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-20">
                        <div className="grid grid-cols-[1.15fr_1fr] gap-4 sm:gap-5" data-reveal="left">
                            <div className="relative aspect-[2/3] overflow-hidden rounded-3xl bg-line">
                                <Image
                                    src={equipmentPhoto}
                                    alt="Four Primeway cleaners preparing equipment together before a job"
                                    fill
                                    placeholder="blur"
                                    sizes="(min-width: 1024px) 26vw, 50vw"
                                    className="object-cover"
                                />
                            </div>
                            <div className="flex flex-col gap-4 sm:gap-5">
                                <div className="rounded-3xl bg-brand-2 p-5 text-white sm:p-7">
                                    <p className="text-3xl font-bold tracking-tight sm:text-5xl">{BUSINESS.foundedYear}</p>
                                    <p className="mt-1 text-sm font-medium">The year we started</p>
                                </div>
                                <div className="relative min-h-0 flex-1 overflow-hidden rounded-3xl bg-line">
                                    <Image
                                        src={moppingPhoto}
                                        alt="Cleaner mopping a hard floor beside a bucket marked caution wet floor"
                                        fill
                                        placeholder="blur"
                                        sizes="(min-width: 1024px) 22vw, 42vw"
                                        className="object-cover object-[22%_50%]"
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-col gap-5" data-reveal="right">
                            <SectionTag>Our Story</SectionTag>
                            <h2 id="story-heading" className="text-3xl font-semibold tracking-tight text-balance text-ink sm:text-5xl">
                                Built on Doing the Job <span className="text-brand-2">Properly</span>
                            </h2>
                            <p className="leading-relaxed text-body-2">
                                {`We started Primeway in ${BUSINESS.foundedYear} with a simple idea: businesses should be able to rely on their cleaners.`}{" "}
                                That means turning up when we say we will, following the agreed scope, and
                                fixing things quickly if something isn&rsquo;t right.
                            </p>
                            <p className="leading-relaxed text-body-2">
                                Today our teams look after offices, healthcare and education facilities, industrial sites and
                                retail spaces. The settings vary, but the approach is the same. We learn how your site works, plan
                                around it, and send people you&rsquo;re comfortable having in your building.
                            </p>
                            <Link href="/industries" className="group inline-flex w-fit items-center gap-1.5 py-1 text-sm font-medium text-ink hover:text-brand-2">
                                See the industries we serve
                                <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
                            </Link>
                        </div>
                    </div>
                </section>

                <section aria-labelledby="mission-heading" className="relative isolate overflow-hidden bg-ink text-white">
                    <Image src={floorCarePhoto} alt="" fill placeholder="blur" sizes="100vw" className="-z-20 object-cover object-[50%_65%]" />
                    <div aria-hidden="true" className="absolute inset-0 -z-10 bg-ink/85" />
                    <div className="mx-auto max-w-[1368px] px-5 py-16 sm:px-8 lg:py-24">
                        <h2 id="mission-heading" className="max-w-2xl text-3xl font-semibold tracking-tight text-balance sm:text-5xl" data-reveal>
                            What We&rsquo;re <span className="text-brand-2">Working Towards</span>
                        </h2>
                        <div className="mt-10 grid gap-5 lg:grid-cols-2 lg:gap-6">
                            <div className="rounded-3xl border border-white/15 bg-white/10 p-7 backdrop-blur-md sm:p-9" data-reveal>
                                <Target size={28} className="text-brand-2" aria-hidden="true" />
                                <h3 className="mt-5 text-xl font-semibold">Our mission</h3>
                                <p className="mt-3 leading-relaxed text-white/80 sm:text-lg">
                                    To give every client a clean, safe workplace by putting safety first, listening carefully and
                                    building partnerships that last.
                                </p>
                            </div>
                            <div className="rounded-3xl border border-white/15 bg-white/10 p-7 backdrop-blur-md sm:p-9" data-reveal style={revealDelay(120)}>
                                <Eye size={28} className="text-brand-2" aria-hidden="true" />
                                <h3 className="mt-5 text-xl font-semibold">Our vision</h3>
                                <p className="mt-3 leading-relaxed text-white/80 sm:text-lg">
                                    To be a cleaning partner that businesses across {BUSINESS.serviceArea} trust for quality service,
                                    strict WHS compliance and professional standards.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                <section aria-labelledby="values-heading" className="mx-auto max-w-[1368px] px-5 py-16 sm:px-8 lg:py-24">
                    <h2 id="values-heading" className="max-w-2xl text-3xl font-semibold tracking-tight text-balance text-ink sm:text-5xl" data-reveal>
                        What You Can <span className="text-brand-2">Expect From Us</span>
                    </h2>
                    <ul className="mt-10 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
                        {VALUES.map(({ icon: Icon, title, description }, i) => (
                            <li key={title} data-reveal style={revealDelay(i * 90)}>
                                <div className="flex h-full gap-4 rounded-3xl border border-line bg-white p-5 sm:flex-col sm:gap-5 sm:p-7">
                                    <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-brand-2/10 text-brand-2">
                                        <Icon size={22} aria-hidden="true" />
                                    </span>
                                    <div>
                                        <h3 className="text-lg font-semibold text-ink">{title}</h3>
                                        <p className="mt-1.5 text-sm leading-relaxed text-body-2">{description}</p>
                                    </div>
                                </div>
                            </li>
                        ))}
                    </ul>
                </section>

                <section aria-labelledby="work-heading" className="border-y border-line bg-white">
                    <div className="mx-auto max-w-[1368px] px-5 py-16 sm:px-8 lg:py-24">
                        <div className="flex flex-wrap items-end justify-between gap-6" data-reveal>
                            <div className="flex max-w-2xl flex-col gap-4">
                                <h2 id="work-heading" className="text-3xl font-semibold tracking-tight text-balance text-ink sm:text-5xl">
                                    Our Team <span className="text-brand-2">at Work</span>
                                </h2>
                                <p className="text-body-2">Real photos of our own crew, in the kinds of places we clean.</p>
                            </div>
                            <Link href="/projects" className="group inline-flex items-center gap-1.5 py-1 text-sm font-medium text-ink hover:text-brand-2">
                                Browse example projects
                                <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
                            </Link>
                        </div>
                        <ul className="mt-10 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-12 lg:gap-6">
                            {GALLERY.map(({ photo, alt, title, href, className, sizes }, i) => (
                                <li key={title} className={className} data-reveal style={revealDelay((i % 2) * 120)}>
                                    <Link
                                        href={href}
                                        className="group relative block aspect-[3/2] overflow-hidden rounded-3xl bg-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-2 lg:aspect-auto lg:h-[440px]"
                                    >
                                        <Image
                                            src={photo}
                                            alt={alt}
                                            fill
                                            placeholder="blur"
                                            sizes={sizes}
                                            className={cn(
                                                "object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-105",
                                                photo === glassDoorPhoto && "object-[50%_38%]",
                                            )}
                                        />
                                        <span aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                                        <span className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-4 p-5 text-white sm:p-6">
                                            <span className="text-lg font-semibold tracking-tight sm:text-2xl">{title}</span>
                                            <span
                                                aria-hidden="true"
                                                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-brand-2 transition-all duration-500 group-hover:rotate-45 group-hover:bg-brand-2 group-hover:text-white"
                                            >
                                                <ArrowUpRight size={18} />
                                            </span>
                                        </span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                <section aria-labelledby="support-heading" className="mx-auto max-w-[1368px] px-5 py-16 sm:px-8 lg:py-24">
                    <div className="grid gap-10 lg:grid-cols-[380px_1fr] lg:gap-20">
                        <div className="flex flex-col gap-5" data-reveal="left">
                            <h2 id="support-heading" className="text-3xl font-semibold tracking-tight text-balance text-ink sm:text-5xl">
                                Support Behind <span className="text-brand-2">Every Clean</span>
                            </h2>
                            <p className="text-body-2">Your cleaners aren&rsquo;t on their own. The rest of our team keeps each site running smoothly.</p>
                            <QuoteButton href="/services" icon={ArrowRight} className="w-fit">
                                Explore Our Services
                            </QuoteButton>
                        </div>
                        <ul className="divide-y divide-line border-y border-line">
                            {SUPPORT.map(({ icon: Icon, title, description }, i) => (
                                <li key={title} className="flex gap-5 py-6" data-reveal style={revealDelay(i * 80)}>
                                    <Icon size={24} className="mt-0.5 shrink-0 text-brand-2" aria-hidden="true" />
                                    <div className="sm:grid sm:flex-1 sm:grid-cols-[200px_1fr] sm:gap-6">
                                        <h3 className="text-lg font-semibold text-ink">{title}</h3>
                                        <p className="mt-1 text-body-2 sm:mt-0">{description}</p>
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

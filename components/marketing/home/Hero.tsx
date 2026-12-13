import type { CSSProperties } from "react";
import Image from "next/image";
import { ArrowRight, ChevronDown, Leaf, Phone, ShieldCheck, Star } from "lucide-react";
import { BUSINESS } from "@/lib/constants/business";
import { QuoteButton } from "../QuoteButton";

/** Headline split into words so each can rise out of its own mask on first load; `accent` words are brand orange. */
const HEADLINE: { word: string; accent?: boolean }[] = [
    { word: "Professional" },
    { word: "Commercial", accent: true },
    { word: "Cleaning", accent: true },
    { word: "Services" },
    { word: "in" },
    { word: "Australia" },
];

const TRUST_POINTS = [
    { icon: ShieldCheck, title: "Police & VEVO Checked", text: "Vetted, uniformed staff" },
    { icon: Star, title: "Fully Insured", text: "WHS compliant operations" },
    { icon: Leaf, title: "Eco-Friendly Products", text: "Safer for people & planet" },
] as const;

function delay(ms: number): CSSProperties {
    return { "--d": `${ms}ms` } as CSSProperties;
}

/** The H1 section — the only `<h1>` on the homepage. Entrance animation is pure CSS, so it runs before hydration. */
export function Hero() {
    return (
        <section className="relative isolate -mt-20 overflow-hidden bg-ink text-white sm:-mt-[88px]">
            <div className="hero-zoom absolute inset-0 -z-10">
                <Image
                    src="/images/marketing/home/hero-bg.jpg"
                    alt="Commercial cleaner vacuuming carpet with professional equipment"
                    fill
                    priority
                    sizes="100vw"
                    className="object-cover"
                />
            </div>
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-ink/95 via-ink/70 to-ink/25" />
            <div aria-hidden="true" className="absolute inset-x-0 bottom-0 -z-10 h-40 bg-gradient-to-t from-ink/80 to-transparent" />
            <div
                aria-hidden="true"
                className="absolute -left-32 top-1/3 -z-10 size-[420px] rounded-full bg-brand-2/25 blur-[120px]"
            />

            <div className="mx-auto flex min-h-[100svh] max-w-[1368px] flex-col justify-end gap-14 px-5 pt-32 pb-16 sm:min-h-[760px] sm:px-8 sm:pt-40 sm:pb-24">
                <div className="flex max-w-4xl flex-col gap-7">
                    <div
                        className="hero-fade flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm backdrop-blur-md"
                        style={delay(0)}
                    >
                        <span className="relative flex size-2" aria-hidden="true">
                            <span className="absolute inline-flex size-full motion-safe:animate-ping rounded-full bg-brand-2 opacity-75" />
                            <span className="relative inline-flex size-2 rounded-full bg-brand-2" />
                        </span>
                        Trusted commercial cleaning across {BUSINESS.serviceArea} since {BUSINESS.foundedYear}
                    </div>

                    <h1 className="text-[2.6rem] leading-[1.05] font-semibold tracking-tight sm:text-6xl lg:text-7xl">
                        {HEADLINE.map(({ word, accent }, i) => (
                            <span key={word}>
                                <span className="hero-word-mask">
                                    <span
                                        className={accent ? "hero-word text-brand-2" : "hero-word"}
                                        style={{ "--i": i } as CSSProperties}
                                    >
                                        {word}
                                    </span>
                                </span>{" "}
                            </span>
                        ))}
                    </h1>

                    <p className="hero-fade max-w-2xl text-base text-white/80 sm:text-lg" style={delay(650)}>
                        Reliable regular, deep and hospital-grade cleaning for offices, healthcare, education and
                        industrial facilities — using eco-friendly products and
                        backed by digital quality inspections.
                    </p>

                    <div className="hero-fade flex flex-wrap items-center gap-x-6 gap-y-4" style={delay(800)}>
                        <QuoteButton icon={ArrowRight} className="py-1.5 text-base">
                            Request a Free Quote
                        </QuoteButton>
                        <a
                            href={BUSINESS.phoneHref}
                            className="group inline-flex items-center gap-3 rounded-full border border-white/25 bg-white/5 py-1.5 pr-5 pl-1.5 backdrop-blur-md transition-colors hover:bg-white/15"
                        >
                            <span className="flex size-10 items-center justify-center rounded-full bg-white text-brand-2 transition-transform group-hover:rotate-12">
                                <Phone size={16} aria-hidden="true" />
                            </span>
                            <span className="flex flex-col leading-tight">
                                <span className="text-xs text-white/60">Speak with our team</span>
                                <span className="text-lg font-semibold tracking-tight">{BUSINESS.phone}</span>
                            </span>
                        </a>
                    </div>
                </div>

                <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
                    <ul className="grid gap-3 sm:grid-cols-3">
                        {TRUST_POINTS.map(({ icon: Icon, title, text }, i) => (
                            <li
                                key={title}
                                className="hero-fade flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-4 py-3 backdrop-blur-md"
                                style={delay(950 + i * 120)}
                            >
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-brand-2 text-white">
                                    <Icon size={18} aria-hidden="true" />
                                </span>
                                <span className="flex flex-col">
                                    <span className="text-sm font-semibold">{title}</span>
                                    <span className="text-xs text-white/65">{text}</span>
                                </span>
                            </li>
                        ))}
                    </ul>

                    <a
                        href="#why-choose-us"
                        aria-label="Scroll to learn more"
                        className="hero-fade hidden size-12 shrink-0 items-center justify-center rounded-full border border-white/25 text-white/80 transition-colors hover:border-brand-2 hover:text-brand-2 sm:flex"
                        style={delay(1300)}
                    >
                        <ChevronDown size={20} className="motion-safe:animate-bounce" aria-hidden="true" />
                    </a>
                </div>
            </div>
        </section>
    );
}

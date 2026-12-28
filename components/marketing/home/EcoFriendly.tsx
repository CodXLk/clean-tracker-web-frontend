import Link from "next/link";
import { ArrowRight, Droplets, FileCheck2, Leaf, Recycle, Sprout, Wind } from "lucide-react";
import { SectionTag } from "../SectionTag";
import { QuoteButton } from "../QuoteButton";
import { revealDelay } from "../reveal";

const PRODUCT_FEATURES = [
    {
        icon: Sprout,
        title: "Plant-Based & Biodegradable",
        description: "Where the surface and hygiene requirement allow, we choose plant-derived, readily biodegradable cleaning formulas.",
    },
    {
        icon: Wind,
        title: "Low-VOC & Fragrance-Light",
        description: "Products that keep indoor air fresher for your staff, students, patients and visitors — no heavy chemical smell.",
    },
    {
        icon: Droplets,
        title: "Concentrates & Dosing Control",
        description: "Measured dilution reduces chemical overuse, plastic packaging and transport emissions.",
    },
    {
        icon: Recycle,
        title: "Reusable Microfibre Systems",
        description: "Colour-coded microfibre cloths and mops lift more soil with less water and chemical — and are laundered, not thrown away.",
    },
    {
        icon: Leaf,
        title: "Eco-Friendly Consumables",
        description: "Washroom paper, soap and sanitiser supplied through our hygiene service, with lower-impact options available.",
    },
    {
        icon: FileCheck2,
        title: "Safety Data Sheets On File",
        description: "Every product we bring on site has a current SDS, and our team is trained in safe handling and storage.",
    },
] as const;

/** Highlights the eco-friendly product approach. Keep claims general until specific brands/certifications are confirmed. */
export function EcoFriendly() {
    return (
        <section id="eco-friendly" aria-labelledby="eco-heading" className="relative overflow-hidden bg-[#F3F8F2]">
            <div aria-hidden="true" className="absolute -top-32 -left-32 size-[480px] rounded-full bg-emerald-300/30 blur-[120px]" />
            <div aria-hidden="true" className="absolute -right-24 -bottom-40 size-[420px] rounded-full bg-brand-2/15 blur-[120px]" />
            <Leaf aria-hidden="true" className="absolute top-16 right-10 hidden size-40 rotate-12 text-emerald-600/10 lg:block" />

            <div className="relative mx-auto grid max-w-[1368px] gap-12 px-5 py-20 sm:px-8 lg:grid-cols-[420px_1fr] lg:gap-16 lg:py-28">
                <div className="flex flex-col gap-6 lg:sticky lg:top-28 lg:self-start" data-reveal="left">
                    <SectionTag className="border-emerald-700/20 bg-white/70 text-emerald-800">Eco-Friendly Cleaning Products</SectionTag>
                    <h2 id="eco-heading" className="text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
                        Greener Products. <span className="text-emerald-700">Healthier</span> Workplaces.
                    </h2>
                    <p className="text-body-2">
                        A clean workplace shouldn&rsquo;t cost the environment or the people in it. We build every cleaning
                        program around lower-impact products and methods — without compromising on hygiene.
                    </p>
                    <p className="rounded-2xl border border-emerald-700/15 bg-white/70 p-4 text-sm text-body-2 backdrop-blur">
                        <strong className="font-semibold text-ink">Hygiene comes first:</strong>{" "}
                        where infection control
                        requires it, we use hospital-grade disinfectants included on the Australian Register of
                        Therapeutic Goods (ARTG), applied only where they&rsquo;re needed.
                    </p>
                    <div className="flex flex-wrap items-center gap-4">
                        <QuoteButton href="/contact" icon={Leaf}>
                            Ask About Our Eco Products
                        </QuoteButton>
                        <Link
                            href="/blog/sustainable-workplaces-eco-friendly-cleaning-practices"
                            className="group inline-flex items-center gap-1.5 text-sm font-medium text-emerald-800 hover:text-emerald-900"
                        >
                            Read our sustainability guide
                            <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
                        </Link>
                    </div>
                </div>

                <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5">
                    {PRODUCT_FEATURES.map(({ icon: Icon, title, description }, i) => (
                        <li key={title} data-reveal style={revealDelay((i % 2) * 120 + Math.floor(i / 2) * 80)}>
                            <div className="group relative flex h-full gap-4 overflow-hidden rounded-2xl border border-white bg-white/80 p-5 sm:block sm:p-7 shadow-[0_1px_2px_rgba(0,0,0,0.04)] backdrop-blur transition-[box-shadow,translate] duration-500 hover:-translate-y-1.5 hover:shadow-[0_28px_50px_-28px_rgba(4,120,87,0.45)]">
                                <div
                                    aria-hidden="true"
                                    className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-emerald-500 to-brand-2 transition-transform duration-500 group-hover:scale-x-100"
                                />
                                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald-600/10 text-emerald-700 transition-all duration-500 group-hover:rotate-6 group-hover:bg-emerald-600 group-hover:text-white">
                                    <Icon size={22} aria-hidden="true" />
                                </span>
                                <div>
                                    <h3 className="text-lg font-semibold text-ink sm:mt-5">{title}</h3>
                                    <p className="mt-1.5 text-sm leading-relaxed text-body-2 sm:mt-2">{description}</p>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}

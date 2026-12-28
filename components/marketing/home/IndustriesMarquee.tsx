import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { INDUSTRIES } from "@/lib/constants/industries";
import { SectionTag } from "../SectionTag";

/** Continuous marquee of the sectors served. The second copy only exists to make the loop seamless, so it's hidden from AT. */
export function IndustriesMarquee() {
    return (
        <section aria-labelledby="industries-heading" className="overflow-hidden bg-white py-20 lg:py-24">
            <div className="mx-auto flex max-w-[1368px] flex-col items-start justify-between gap-6 px-5 sm:flex-row sm:items-end sm:px-8" data-reveal>
                <div className="flex flex-col gap-4">
                    <SectionTag>Industries We Serve</SectionTag>
                    <h2 id="industries-heading" className="max-w-2xl text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
                        Cleaning Programs Built for <span className="text-brand-2">Your Sector</span>
                    </h2>
                </div>
                <Link href="/industries" className="group inline-flex items-center gap-1.5 text-sm font-medium text-ink hover:text-brand-2">
                    Explore all industries
                    <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
                </Link>
            </div>

            <div className="marquee relative mt-12" data-reveal>
                <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-white to-transparent sm:w-40" />
                <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-white to-transparent sm:w-40" />

                <div className="marquee-track flex w-max motion-reduce:w-full motion-reduce:px-5 sm:motion-reduce:px-8">
                    {[0, 1].map((copy) => (
                        <ul
                            key={copy}
                            aria-hidden={copy === 1 || undefined}
                            className={copy === 1 ? "flex shrink-0 gap-4 pr-4 motion-reduce:hidden" : "flex shrink-0 gap-4 pr-4 motion-reduce:shrink motion-reduce:flex-wrap"}
                        >
                            {INDUSTRIES.map(({ slug, name, icon: Icon }) => (
                                <li key={name}>
                                    <Link
                                        href={`/industries#${slug}`}
                                        tabIndex={copy === 1 ? -1 : undefined}
                                        className="group flex items-center gap-3 rounded-full border border-line bg-surface-muted py-2 pr-6 pl-2 whitespace-nowrap transition-colors hover:border-brand-2 hover:bg-white"
                                    >
                                        <span className="flex size-11 items-center justify-center rounded-full bg-white text-brand-2 shadow-sm transition-colors group-hover:bg-brand-2 group-hover:text-white">
                                            <Icon size={20} aria-hidden="true" />
                                        </span>
                                        <span className="text-base font-medium text-ink">{name}</span>
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    ))}
                </div>
            </div>
        </section>
    );
}

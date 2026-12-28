import Image from "next/image";
import { ChevronRight, Phone } from "lucide-react";
import { BUSINESS } from "@/lib/constants/business";
import { QuoteButton } from "../QuoteButton";

/**
 * Closing banner above the Footer. The team fills the photo edge to edge, so the copy sits beside it (or below it
 * on smaller screens) rather than on top, and the photo fades into the ink background it shares with the Footer.
 */
export function ComplianceCta() {
    return (
        <section aria-labelledby="compliance-cta-heading" className="relative overflow-hidden border-b border-white/10 bg-ink">
            <div className="relative aspect-[3/2] w-full sm:aspect-[2/1] xl:absolute xl:inset-y-0 xl:left-0 xl:aspect-auto xl:w-[calc(50%+180px)]">
                <Image
                    src="/images/marketing/home/Our-Uniformed-Cleaning-Team.jpg"
                    alt="Four Primeway Property Services cleaners in branded green uniforms talking on site"
                    fill
                    sizes="(min-width: 1280px) 63vw, 100vw"
                    className="object-cover object-[50%_30%]"
                />
                <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-ink via-transparent via-25% to-transparent xl:bg-gradient-to-l xl:via-20%"
                />
            </div>

            <div className="relative mx-auto flex max-w-[1368px] px-5 pt-6 pb-16 sm:px-8 sm:pb-20 xl:min-h-[600px] xl:items-center xl:justify-end xl:py-20">
                <div className="flex max-w-2xl flex-col gap-6 xl:w-[390px]" data-reveal="right">
                    <h2 id="compliance-cta-heading" className="text-3xl font-semibold tracking-tight text-balance text-white sm:text-5xl xl:text-[2.75rem] xl:leading-[1.1]">
                        Maintain a Safe, Hygienic &amp; <span className="text-brand-2">Compliant</span> Workplace
                    </h2>
                    <p className="text-white/80">
                        Partner with Primeway Property Services for reliable commercial cleaning and property
                        maintenance solutions tailored to your industry across Australia.
                    </p>
                    <div className="flex flex-wrap items-center gap-4">
                        <QuoteButton href="/contact" icon={ChevronRight} className="w-fit">
                            Request a Free Quote
                        </QuoteButton>
                        <a
                            href={BUSINESS.phoneHref}
                            className="inline-flex h-12 items-center gap-2 rounded-full border border-white/25 px-5 text-sm font-medium text-white transition-colors hover:bg-white hover:text-ink"
                        >
                            <Phone size={16} aria-hidden="true" />
                            Call {BUSINESS.phone}
                        </a>
                    </div>
                </div>
            </div>
        </section>
    );
}

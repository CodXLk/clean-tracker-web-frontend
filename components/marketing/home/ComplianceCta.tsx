import Image from "next/image";
import { ChevronRight, Phone } from "lucide-react";
import { BUSINESS } from "@/lib/constants/business";
import { QuoteButton } from "../QuoteButton";

/** Full-bleed banner between the FAQ and Footer — content aligned to the right. */
export function ComplianceCta() {
    return (
        <section className="relative isolate min-h-[460px] overflow-hidden bg-ink sm:min-h-[580px]">
            <div className="absolute inset-0 -z-10" data-reveal="zoom">
                <Image
                    src="/images/marketing/home/compliance-cta-bg.jpg"
                    alt="Cleaner maintaining a compliant commercial workplace"
                    fill
                    sizes="100vw"
                    className="object-cover"
                    style={{ transform: "scaleX(-1)" }}
                />
            </div>
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-l from-ink/95 via-ink/75 to-ink/30" />

            <div className="relative mx-auto flex h-full max-w-[1368px] justify-end px-5 py-20 sm:px-8 sm:py-28">
                <div className="flex max-w-xl flex-col gap-6 text-left" data-reveal="right">
                    <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-5xl">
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
                            className="inline-flex items-center gap-2 rounded-full border border-white/25 px-5 py-3 text-sm font-medium text-white backdrop-blur transition-colors hover:bg-white hover:text-ink"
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

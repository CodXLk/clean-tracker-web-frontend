import type { Metadata } from "next";
import { ArrowRight, Phone } from "lucide-react";
import { SectionTag } from "@/components/marketing/SectionTag";
import { Navbar } from "@/components/marketing/Navbar";
import { Footer } from "@/components/marketing/Footer";
import { JsonLd } from "@/components/marketing/JsonLd";
import { QuoteButton } from "@/components/marketing/QuoteButton";
import { ServicesGrid } from "@/components/marketing/ServicesGrid";
import { ProcessSteps } from "@/components/marketing/home/ProcessSteps";
import { ComplianceCta } from "@/components/marketing/home/ComplianceCta";
import { BUSINESS } from "@/lib/constants/business";
import { SERVICES } from "@/lib/constants/marketing-services";

export const metadata: Metadata = {
    title: "Our Services",
    description:
        "Regular, deep, carpet, window, hard floor, exterior and hygiene cleaning services for commercial facilities across Australia from Primeway Property Services.",
    alternates: { canonical: "/services" },
};

export default function ServicesPage() {
    return (
        <>
            <JsonLd
                data={{
                    "@context": "https://schema.org",
                    "@type": "ItemList",
                    name: "Commercial cleaning services",
                    itemListElement: SERVICES.map((service, i) => ({
                        "@type": "ListItem",
                        position: i + 1,
                        name: service.name,
                        url: `${BUSINESS.siteUrl}/services/${service.slug}`,
                    })),
                }}
            />
            <Navbar />
            <main>
                <section className="relative overflow-hidden border-b border-line bg-surface-muted">
                    <div aria-hidden="true" className="absolute -top-40 -right-32 size-[480px] rounded-full bg-brand-2/15 blur-[130px]" />
                    <div className="relative mx-auto grid max-w-[1368px] gap-8 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[1fr_400px] lg:items-end lg:gap-16 lg:py-20">
                        <div className="flex flex-col gap-5">
                            <SectionTag>Our Services</SectionTag>
                            <h1 className="max-w-3xl text-4xl leading-[1.08] font-semibold tracking-tight text-balance text-ink sm:text-6xl">
                                Commercial Cleaning <span className="text-brand-2">Solutions</span> Across {BUSINESS.serviceArea}
                            </h1>
                        </div>
                        <div className="flex flex-col gap-6">
                            <p className="text-body-2 sm:text-lg">
                                From daily office care to exterior washing and floor restoration, {BUSINESS.name} delivers
                                commercial cleaning planned around your site, your hours and your standards.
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
                    </div>
                </section>

                <ServicesGrid />
                <ProcessSteps />
                <ComplianceCta />
            </main>
            <Footer />
        </>
    );
}

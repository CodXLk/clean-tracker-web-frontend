import type { Metadata } from "next";
import { Navbar } from "@/components/marketing/Navbar";
import { Footer } from "@/components/marketing/Footer";
import { JsonLd } from "@/components/marketing/JsonLd";
import { Hero } from "@/components/marketing/home/Hero";
import { TrustStats } from "@/components/marketing/home/TrustStats";
import { WhyChooseUs } from "@/components/marketing/home/WhyChooseUs";
import { ServicesShowcase } from "@/components/marketing/home/ServicesShowcase";
import { EcoFriendly } from "@/components/marketing/home/EcoFriendly";
import { ProcessSteps } from "@/components/marketing/home/ProcessSteps";
import { IndustriesMarquee } from "@/components/marketing/home/IndustriesMarquee";
import { BlogTeaser } from "@/components/marketing/home/BlogTeaser";
import { HomeFaq } from "@/components/marketing/home/HomeFaq";
import { ComplianceCta } from "@/components/marketing/home/ComplianceCta";
import { BUSINESS } from "@/lib/constants/business";
import { SERVICES } from "@/lib/constants/marketing-services";

export const metadata: Metadata = {
    title: "Commercial Cleaning Services in Australia",
    description:
        "Police-checked, fully insured commercial cleaners. Primeway Property Services delivers regular, deep, hospital-grade, carpet and window cleaning with eco-friendly products across Australia. Request a free quote.",
    alternates: { canonical: "/" },
};

export default function HomePage() {
    return (
        <>
            <JsonLd
                data={{
                    "@context": "https://schema.org",
                    "@type": "LocalBusiness",
                    "@id": `${BUSINESS.siteUrl}/#business`,
                    name: BUSINESS.name,
                    legalName: BUSINESS.legalName,
                    description:
                        "Commercial cleaning and property maintenance services for offices, healthcare, education, retail and industrial facilities across Australia.",
                    telephone: BUSINESS.phone,
                    email: BUSINESS.email,
                    url: BUSINESS.siteUrl,
                    logo: `${BUSINESS.siteUrl}/images/marketing/brand/logo.png`,
                    image: `${BUSINESS.siteUrl}/images/marketing/home/hero-bg.jpg`,
                    address: {
                        "@type": "PostalAddress",
                        streetAddress: BUSINESS.streetAddress,
                        addressLocality: BUSINESS.addressLocality,
                        addressRegion: BUSINESS.addressRegion,
                        postalCode: BUSINESS.postalCode,
                        addressCountry: BUSINESS.addressCountry,
                    },
                    areaServed: { "@type": "Country", name: BUSINESS.serviceArea },
                    foundingDate: String(BUSINESS.foundedYear),
                    hasOfferCatalog: {
                        "@type": "OfferCatalog",
                        name: "Commercial cleaning services",
                        itemListElement: SERVICES.map((service) => ({
                            "@type": "Offer",
                            itemOffered: {
                                "@type": "Service",
                                name: service.name,
                                description: service.shortDescription,
                                url: `${BUSINESS.siteUrl}/services/${service.slug}`,
                            },
                        })),
                    },
                }}
            />
            <JsonLd
                data={{
                    "@context": "https://schema.org",
                    "@type": "WebSite",
                    name: BUSINESS.name,
                    url: BUSINESS.siteUrl,
                    publisher: { "@id": `${BUSINESS.siteUrl}/#business` },
                }}
            />
            <Navbar />
            <main>
                <Hero />
                <TrustStats />
                <WhyChooseUs />
                <ServicesShowcase />
                <EcoFriendly />
                <ProcessSteps />
                <IndustriesMarquee />
                <BlogTeaser />
                <HomeFaq />
                <ComplianceCta />
            </main>
            <Footer />
        </>
    );
}

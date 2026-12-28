import { Headset, Settings2, ShieldCheck, Tag } from "lucide-react";
import { SectionTag } from "../SectionTag";
import { QuoteButton } from "../QuoteButton";
import { BUSINESS } from "@/lib/constants/business";
import { revealDelay } from "../reveal";

const REASONS = [
    {
        icon: ShieldCheck,
        title: "Highly Skilled & Verified Team",
        description:
            "Our professional, uniformed staff undergo strict Police Checks, VEVO work rights checks, and comprehensive safety inductions.",
    },
    {
        icon: Tag,
        title: "Flexible Service Scheduling",
        description:
            "We customise our cleaning schedules to meet your operational requirements, ensuring minimal disruption to your business.",
    },
    {
        icon: Settings2,
        title: "Continuous Quality Assurance",
        description:
            "We continuously monitor our cleaning processes through periodic audits and digital inspections to ensure strict compliance and service consistency.",
    },
    {
        icon: Headset,
        title: "Fast Client Response",
        description:
            "We pride ourselves on responding promptly and efficiently to client requests, concerns, and changing operational requirements.",
    },
] as const;

/** Full compliance detail now lives on its own /compliance page — this section stays a general "why choose us" overview. */
export function WhyChooseUs() {
    return (
        <section id="why-choose-us" aria-labelledby="why-choose-us-heading" className="relative mx-auto max-w-[1368px] scroll-mt-24 px-5 py-20 sm:px-8 lg:py-28">
            <div className="grid gap-10 lg:grid-cols-[380px_1fr] lg:gap-16">
                <div className="flex flex-col justify-between gap-10 lg:sticky lg:top-28 lg:self-start">
                    <div className="flex flex-col gap-4" data-reveal="left">
                        <SectionTag>Why Choose {BUSINESS.name}</SectionTag>
                        <h2 id="why-choose-us-heading" className="text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
                            Tailored Commercial Cleaning <span className="text-brand-2">Solutions</span>
                        </h2>
                        <p className="text-body-2">
                            {BUSINESS.name} delivers reliable, professional, and high-quality cleaning services backed
                            by strong operational support. We customise our cleaning programs to suit your exact
                            operational requirements, schedules, and industry standards.
                        </p>
                    </div>
                    <div data-reveal="left" style={revealDelay(150)}>
                        <QuoteButton href="/services" icon={Settings2} className="w-fit">
                            View Our Specialised Services
                        </QuoteButton>
                    </div>
                </div>

                <ul className="grid gap-4 sm:grid-cols-2 sm:gap-5">
                    {REASONS.map(({ icon: Icon, title, description }, i) => (
                        <li key={title} data-reveal style={revealDelay(i * 120)}>
                            <div className="group relative h-full overflow-hidden rounded-2xl border border-line bg-white p-5 sm:p-7 shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-[box-shadow,border-color,translate] duration-500 hover:-translate-y-1.5 hover:border-brand-2/40 hover:shadow-[0_24px_48px_-24px_rgba(240,133,25,0.45)]">
                                <div
                                    aria-hidden="true"
                                    className="absolute -top-16 -right-16 size-40 rounded-full bg-brand-2/10 blur-2xl transition-transform duration-700 group-hover:scale-150"
                                />
                                <span className="absolute top-6 right-7 hidden text-5xl font-bold text-line/80 transition-colors group-hover:text-brand-2/20 sm:block" aria-hidden="true">
                                    {String(i + 1).padStart(2, "0")}
                                </span>
                                <div className="relative flex gap-4 sm:block">
                                    <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-2/10 text-brand-2 transition-colors duration-500 group-hover:bg-brand-2 group-hover:text-white">
                                        <Icon size={22} aria-hidden="true" />
                                    </span>
                                    <div>
                                        <h3 className="text-lg font-semibold text-ink sm:mt-6 sm:text-xl">{title}</h3>
                                        <p className="mt-1.5 text-sm leading-relaxed text-body-2 sm:mt-3">{description}</p>
                                    </div>
                                </div>
                            </div>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}

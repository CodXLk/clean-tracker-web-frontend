import Image from "next/image";
import { ClipboardList, ShieldCheck, SquareCheckBig, Users } from "lucide-react";
import { SectionTag } from "../SectionTag";
import { revealDelay } from "../reveal";

const STEPS = [
    {
        icon: SquareCheckBig,
        title: "Request a Consultation",
        description: "Share your facility requirements, operational schedules, and specific industry standards with our team.",
    },
    {
        icon: ClipboardList,
        title: "Tailored Cleaning Plan",
        description: "We design a customized cleaning program aligned with your budget, facility needs, and WHS requirements.",
    },
    {
        icon: Users,
        title: "Qualified Team On-Site",
        description:
            "Our uniformed, police-checked cleaners arrive on schedule with commercial-grade equipment and eco-friendly products.",
    },
    {
        icon: ShieldCheck,
        title: "Continuous Quality Assurance",
        description:
            "Maintain a clean, safe workplace supported by regular supervisor audits, digital inspections, and fast client response.",
    },
] as const;

/** A numbered 4-step timeline; the connecting line draws itself as the section scrolls into view. */
export function ProcessSteps() {
    return (
        <section aria-labelledby="process-heading" className="relative overflow-hidden bg-surface-muted">
            <div className="mx-auto max-w-[1368px] px-5 py-20 sm:px-8 lg:py-28">
                <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
                    <div className="flex max-w-2xl flex-col gap-4" data-reveal>
                        <SectionTag>Our Cleaning Process</SectionTag>
                        <h2 id="process-heading" className="text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
                            How We Deliver Tailored <span className="text-brand-2">Commercial Cleaning</span>
                        </h2>
                    </div>
                    <div className="flex items-center gap-4" data-reveal style={revealDelay(120)}>
                        <Image src="/images/marketing/brand/logo.png" alt="Primeway Property Services" width={254} height={114} className="h-auto w-32" />
                        <p className="max-w-xs text-sm text-body-2">From first consultation to ongoing quality audits — one accountable team.</p>
                    </div>
                </div>

                <div className="relative mt-14">
                    <div aria-hidden="true" className="absolute top-7 right-[12.5%] left-[12.5%] hidden h-0.5 bg-line lg:block">
                        <div data-reveal="line" className="h-full w-full bg-gradient-to-r from-brand-2 to-brand-2-dark" />
                    </div>

                    <ol className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
                        {STEPS.map(({ icon: Icon, title, description }, i) => (
                            <li key={title} className="relative flex items-start gap-4 sm:flex-col sm:gap-0 lg:items-center lg:text-center" data-reveal style={revealDelay(200 + i * 180)}>
                                {i < STEPS.length - 1 && (
                                    <span aria-hidden="true" className="absolute top-14 -bottom-5 left-[27px] w-0.5 bg-brand-2/30 sm:hidden" />
                                )}
                                <span className="relative z-10 flex size-14 shrink-0 items-center justify-center rounded-full border-4 border-surface-muted bg-brand-2 text-white shadow-[0_10px_30px_-10px_rgba(240,133,25,0.8)]">
                                    <Icon size={22} aria-hidden="true" />
                                </span>
                                <div className="group w-full flex-1 rounded-2xl border border-line bg-white p-5 sm:mt-6 sm:p-6 transition-[box-shadow,translate] duration-500 hover:-translate-y-1 hover:shadow-xl">
                                    <p className="text-xs font-semibold tracking-[0.2em] text-brand-2">STEP {String(i + 1).padStart(2, "0")}</p>
                                    <h3 className="mt-2 text-lg font-semibold text-ink sm:text-xl">{title}</h3>
                                    <p className="mt-2 text-sm leading-relaxed text-body-2">{description}</p>
                                </div>
                            </li>
                        ))}
                    </ol>
                </div>
            </div>
        </section>
    );
}

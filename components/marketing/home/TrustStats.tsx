import { BUSINESS } from "@/lib/constants/business";
import { SERVICES } from "@/lib/constants/marketing-services";
import { INDUSTRIES } from "@/lib/constants/industries";
import { revealDelay } from "../reveal";

/** Verifiable facts only — every figure is derived from the real business/service/industry data. */
const STATS = [
    { value: String(BUSINESS.foundedYear), label: "Established", detail: `Serving ${BUSINESS.serviceArea} since ${BUSINESS.foundedYear}` },
    { value: String(SERVICES.length), label: "Specialised services", detail: "From daily cleans to strip & seal" },
    { value: String(INDUSTRIES.length), label: "Industries served", detail: "Health, education, logistics & more" },
    { value: "WHS", label: "Compliant operations", detail: "Police & VEVO checked, fully insured" },
] as const;

export function TrustStats() {
    return (
        <section aria-label="Primeway at a glance" className="relative z-10 mx-auto -mt-8 max-w-[1368px] px-5 sm:-mt-12 sm:px-8">
            <ul className="grid grid-cols-2 overflow-hidden rounded-3xl border border-line bg-white shadow-[0_30px_60px_-30px_rgba(46,46,46,0.35)] lg:grid-cols-4">
                {STATS.map(({ value, label, detail }, i) => (
                    <li
                        key={label}
                        data-reveal
                        style={revealDelay(i * 100)}
                        className="flex flex-col gap-1 border-line p-5 sm:p-8 [&:nth-child(-n+2)]:border-b lg:[&:nth-child(-n+2)]:border-b-0 [&:nth-child(odd)]:border-r lg:[&:not(:last-child)]:border-r"
                    >
                        <span className="text-3xl font-bold tracking-tight text-brand-2 sm:text-5xl">{value}</span>
                        <span className="text-sm font-semibold text-ink sm:text-base">{label}</span>
                        <span className="text-xs text-body-2 sm:text-sm">{detail}</span>
                    </li>
                ))}
            </ul>
        </section>
    );
}

import type { CSSProperties, ReactNode } from "react";
import Image from "next/image";
import { Check, Download, ExternalLink, FileCheck2, FlaskConical, Mail, MapPin, Phone, ShieldCheck, Users } from "lucide-react";
import { ScrollReveal } from "@/components/marketing/ScrollReveal";
import { SectionTag } from "@/components/marketing/SectionTag";
import { revealDelay } from "@/components/marketing/reveal";
import { SITE_TYPE_LABELS } from "@/features/user-management/schemas/site.schema";
import { BUSINESS } from "@/lib/constants/business";
import { cn } from "@/lib/utils/cn";
import { formatDate } from "@/lib/utils/format";
import { fileSize, type SitePublicPage } from "../schemas/sitePublicPage.schema";
import { CleanerPhoto } from "./CleanerPhoto";

const wrap = "mx-auto w-full max-w-[1168px] px-5 sm:px-8";

/** The card tops cycle through the brand's colours. */
const BANDS = [
  "from-[#0B585A] to-[#17807F]",
  "from-brand-2 to-[#F7A94F]",
  "from-emerald-700 to-emerald-500",
  "from-[#1B5468] to-[#3A86A0]",
] as const;

function delay(ms: number): CSSProperties {
  return { "--d": `${ms}ms` } as CSSProperties;
}

/** The logo and phone number on every public site page. */
export function SitePageHeader() {
  return (
    <header className="sticky top-0 z-50 p-3 sm:p-4">
      <div className="mx-auto flex h-16 max-w-[1168px] items-center justify-between gap-3 rounded-full bg-white/95 pr-2 pl-5 shadow-lg backdrop-blur">
        <Image src="/images/marketing/brand/logo.png" alt={BUSINESS.name} width={491} height={220} priority className="h-11 w-auto" />
        <a
          href={BUSINESS.phoneHref}
          aria-label={`Call ${BUSINESS.name} on ${BUSINESS.phone}`}
          className="inline-flex items-center gap-3 rounded-full bg-brand-2 py-1 pr-1 pl-1 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-brand-2-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-2 min-[400px]:pl-5"
        >
          <span className="hidden min-[400px]:inline">{BUSINESS.phone}</span>
          <span className="flex size-10 items-center justify-center rounded-full bg-white text-brand-2"><Phone size={16} aria-hidden="true" /></span>
        </a>
      </div>
    </header>
  );
}

export function SitePageFooter() {
  return (
    <footer className="bg-ink text-white">
      <div className={cn(wrap, "flex flex-col gap-1 py-6 text-sm text-white/60 sm:flex-row sm:justify-between")}>
        <p>© {new Date().getFullYear()} {BUSINESS.legalName} (T/A {BUSINESS.tradingAs})</p>
        <p>ABN {BUSINESS.abn}</p>
      </div>
      <ScrollReveal />
    </footer>
  );
}

/** What someone sees after scanning the QR code displayed at a site. `code` is the site's public code. */
export function SitePublicPageView({ code, page }: { code: string; page: SitePublicPage }) {
  const type = page.siteType && !["GENERAL", "WORK_ORDER"].includes(page.siteType)
    ? SITE_TYPE_LABELS[page.siteType as keyof typeof SITE_TYPE_LABELS]
    : undefined;
  const files = `/api/public-sites/${encodeURIComponent(code)}`;

  return (
    <div className="flex flex-1 flex-col bg-white">
      <SitePageHeader />
      <main className="flex-1">
        <section className="relative isolate -mt-[88px] overflow-hidden bg-ink text-white sm:-mt-24">
          <div className="hero-zoom absolute inset-0 -z-10">
            <Image src="/images/marketing/about/primeway-team-on-site.webp" alt="" fill priority sizes="100vw" className="object-cover object-[50%_35%]" />
          </div>
          <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-ink via-ink/75 to-[#0B585A]/45 lg:bg-gradient-to-r lg:from-ink lg:via-ink/75 lg:to-[#0B585A]/25" />
          <div aria-hidden="true" className="absolute top-1/3 -left-32 -z-10 size-[420px] rounded-full bg-brand-2/30 blur-[120px]" />
          <div className={cn(wrap, "flex min-h-[560px] flex-col justify-end gap-6 pt-44 pb-28 sm:min-h-[600px]")}>
            <p className="hero-fade flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm backdrop-blur-md" style={delay(0)}>
              <span aria-hidden="true" className="size-2 rounded-full bg-brand-2" />
              {type ? `${type} · ` : ""}Cleaned by {BUSINESS.name}
            </p>
            <h1 className="hero-fade max-w-3xl text-[2.4rem] leading-[1.08] font-semibold tracking-tight text-balance break-words sm:text-6xl" style={delay(120)}>
              {page.siteName}
            </h1>
            {page.address && (
              <p className="hero-fade flex max-w-2xl items-start gap-2.5 text-base text-white/85 sm:text-lg" style={delay(240)}>
                <MapPin size={20} aria-hidden="true" className="mt-1 shrink-0 text-brand-2" /> {page.address}
              </p>
            )}
          </div>
        </section>

        <div className={cn(wrap, "relative z-10 -mt-14")}>
          <dl className="grid grid-cols-2 overflow-hidden rounded-3xl bg-white shadow-[0_24px_60px_-24px_rgba(46,46,46,0.35)] sm:grid-cols-3">
            <Fact value={String(page.cleaners.length)} label={page.cleaners.length === 1 ? "Cleaner at this site" : "Cleaners at this site"} />
            <Fact value={String(page.safetySheets.length)} label={page.safetySheets.length === 1 ? "Safety data sheet" : "Safety data sheets"} className="border-l" />
            <Fact value={String(BUSINESS.foundedYear)} label={`Serving ${BUSINESS.serviceArea} since`} className="col-span-2 border-t sm:col-span-1 sm:border-t-0 sm:border-l" />
          </dl>
        </div>

        <section aria-labelledby="team-heading" className={cn(wrap, "py-16 lg:py-24")}>
          <div className="mb-9 flex max-w-2xl flex-col gap-4" data-reveal="left">
            <SectionTag>Your cleaning team</SectionTag>
            <h2 id="team-heading" className="text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
              The people who <span className="text-brand-2">clean here</span>
            </h2>
          </div>
          {page.cleaners.length === 0 ? (
            <Empty icon={<Users size={22} aria-hidden="true" />}>No cleaners are listed for this site yet. Call us to ask who looks after it.</Empty>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {page.cleaners.map((c, i) => (
                <li key={c.id} data-reveal style={revealDelay((i % 4) * 90)}>
                  <div className="flex h-full flex-col items-center overflow-hidden rounded-3xl border border-line bg-white pb-5 text-center sm:pb-7 shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
                    <div aria-hidden="true" className={cn("h-16 w-full bg-gradient-to-br sm:h-24", BANDS[i % BANDS.length])} />
                    <div className="-mt-10 sm:-mt-16">
                      <CleanerPhoto src={c.hasPhoto ? `${files}/photos/${c.id}` : null} firstName={c.firstName} lastName={c.lastName} />
                    </div>
                    <h3 className="mt-3 w-full px-2.5 text-base leading-snug font-semibold break-words text-ink sm:mt-4 sm:px-4 sm:text-xl">{c.firstName} {c.lastName}</h3>
                    <p className="mt-1 text-sm text-body-2">Cleaner</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {page.certificates.length > 0 && <Certificates names={page.certificates} />}
        </section>

        <section aria-labelledby="sds-heading" className="relative overflow-hidden bg-[#0B585A] text-white">
          <div aria-hidden="true" className="absolute -top-28 -right-28 size-[420px] rounded-full border-[34px] border-white/[0.06]" />
          <div aria-hidden="true" className="absolute -top-6 -right-6 size-[220px] rounded-full border-[34px] border-white/[0.06]" />
          <div aria-hidden="true" className="absolute -bottom-40 -left-24 size-[380px] rounded-full bg-brand-2/25 blur-[120px]" />
          <div className={cn(wrap, "relative py-16 lg:py-24")}>
            <div className="mb-9 flex max-w-2xl flex-col gap-4" data-reveal="left">
              <SectionTag className="border-white/25 text-white/85">Chemical safety</SectionTag>
              <h2 id="sds-heading" className="text-3xl font-semibold tracking-tight sm:text-5xl">
                Safety data <span className="text-[#FFB765]">sheets</span>
              </h2>
              <p className="text-white/80">For the cleaning chemicals we use at this site. Each sheet covers safe handling, storage and first aid.</p>
            </div>
            {page.safetySheets.length === 0 ? (
              <Empty dark icon={<FileCheck2 size={22} aria-hidden="true" />}>No sheets are listed for this site yet. Call or email us and we&apos;ll send them to you.</Empty>
            ) : (
              <ul className="grid gap-4 lg:grid-cols-2">
                {page.safetySheets.map((s, i) => (
                  <li key={s.id} data-reveal style={revealDelay((i % 2) * 90)}>
                    <div className="flex h-full flex-col gap-4 rounded-2xl bg-white p-5 text-ink sm:flex-row sm:items-center">
                      <div className="flex min-w-0 flex-1 items-center gap-4">
                        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-brand-2/10 text-brand-2-dark"><FlaskConical size={22} aria-hidden="true" /></span>
                        <div className="min-w-0">
                          <h3 className="font-semibold break-words">{s.chemicalName}</h3>
                          <p className="text-sm text-body-2">PDF, {fileSize(s.sizeBytes)} · added {formatDate(s.uploadedAt)}</p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <a
                          href={`${files}/sheets/${s.id}?view=1`} target="_blank" rel="noopener" aria-label={`View the safety data sheet of ${s.chemicalName}`}
                          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full border border-line px-4 text-sm font-medium transition-colors hover:border-brand-2 hover:text-brand-2-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-2"
                        >
                          <ExternalLink size={15} aria-hidden="true" /> View
                        </a>
                        <a
                          href={`${files}/sheets/${s.id}`} download aria-label={`Download the safety data sheet of ${s.chemicalName}`}
                          className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-full bg-brand-2 px-4 text-sm font-medium text-white transition-colors hover:bg-brand-2-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-2"
                        >
                          <Download size={15} aria-hidden="true" /> Download
                        </a>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <SitePageContact />
      </main>
      <SitePageFooter />
    </div>
  );
}

/** Only certificates every cleaner on the page holds, so each one has its tick. */
function Certificates({ names }: { names: string[] }) {
  return (
    <div data-reveal className="mt-5 grid gap-6 rounded-3xl border border-emerald-700/15 bg-[#F3F8F2] p-5 sm:mt-8 sm:p-8 lg:grid-cols-[300px_1fr] lg:items-center lg:gap-10">
      <div className="flex items-start gap-4">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white"><ShieldCheck size={24} aria-hidden="true" /></span>
        <div>
          <h3 className="text-xl font-semibold text-ink">Checks completed</h3>
          <p className="mt-1 text-sm text-body-2">Held by every cleaner on this page and verified by us.</p>
        </div>
      </div>
      <ul className="grid gap-2.5 sm:grid-cols-2">
        {names.map((name) => (
          <li key={name} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3 text-sm font-medium text-ink">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-700 text-white">
              <Check size={16} strokeWidth={3} aria-label="Completed" />
            </span>
            <span className="min-w-0 break-words">{name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SitePageContact() {
  return (
    <section aria-labelledby="contact-heading" className={cn(wrap, "grid gap-8 py-16 lg:grid-cols-[1fr_1.4fr] lg:items-center lg:py-24")}>
      <div className="flex flex-col gap-4" data-reveal="left">
        <SectionTag>Contact us</SectionTag>
        <h2 id="contact-heading" className="text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
          Questions about <span className="text-brand-2">this site?</span>
        </h2>
        <p className="text-body-2">Call or email {BUSINESS.name}.</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-[1fr_1.5fr]">
        <ContactCard href={BUSINESS.phoneHref} icon={<Phone size={22} aria-hidden="true" />} label="Phone" value={BUSINESS.phone} className="bg-brand-2-dark" />
        <ContactCard href={BUSINESS.emailHref} icon={<Mail size={22} aria-hidden="true" />} label="Email" value={BUSINESS.email} className="bg-ink" />
      </div>
    </section>
  );
}

function ContactCard({ href, icon, label, value, className }: { href: string; icon: ReactNode; label: string; value: string; className: string }) {
  return (
    <a href={href} className={cn("group flex flex-col gap-8 rounded-3xl p-6 text-white transition-transform hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-2 motion-reduce:hover:translate-y-0", className)}>
      <span className="flex size-12 items-center justify-center rounded-xl bg-white/15">{icon}</span>
      <span>
        <span className="block text-sm text-white/80">{label}</span>
        <span className="block text-lg font-semibold tracking-tight [overflow-wrap:anywhere]">{value}</span>
      </span>
    </a>
  );
}

function Fact({ value, label, className }: { value: string; label: string; className?: string }) {
  return (
    <div className={cn("flex flex-col-reverse justify-end gap-1 border-line p-5 sm:p-8", className)}>
      <dt className="text-sm text-body-2">{label}</dt>
      <dd className="text-4xl font-semibold tracking-tight text-brand-2 sm:text-5xl">{value}</dd>
    </div>
  );
}

function Empty({ icon, dark, children }: { icon: ReactNode; dark?: boolean; children: ReactNode }) {
  return (
    <div className={cn("flex items-center gap-4 rounded-2xl border border-dashed p-6", dark ? "border-white/30 text-white/85" : "border-line-2 text-body-2")}>
      <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", dark ? "bg-white/10" : "bg-brand-2/10 text-brand-2-dark")}>{icon}</span>
      <p>{children}</p>
    </div>
  );
}

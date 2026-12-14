import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { Navbar } from "@/components/marketing/Navbar";
import { Footer } from "@/components/marketing/Footer";
import { PageHero } from "@/components/marketing/PageHero";
import { JsonLd } from "@/components/marketing/JsonLd";
import { QuoteButton } from "@/components/marketing/QuoteButton";
import { BLOG_POSTS, getBlogPostBySlug } from "@/lib/constants/blog";
import { BUSINESS } from "@/lib/constants/business";
import { getServiceBySlug } from "@/lib/constants/marketing-services";

interface Props {
    params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
    return BLOG_POSTS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    const post = getBlogPostBySlug(slug);
    if (!post) return {};

    return {
        title: post.title,
        description: post.excerpt,
        alternates: { canonical: `/blog/${post.slug}` },
    };
}

export default async function BlogDetailPage({ params }: Props) {
    const { slug } = await params;
    const post = getBlogPostBySlug(slug);
    if (!post) notFound();

    const related = BLOG_POSTS.filter((p) => p.slug !== post.slug).slice(0, 3);
    const service = getServiceBySlug(post.relatedServiceSlug);
    const wordCount = post.body
        .flatMap((section) => [section.heading, ...section.paragraphs, ...(section.bullets ?? [])])
        .join(" ")
        .split(/\s+/).length;
    const readingMinutes = Math.max(1, Math.round(wordCount / 220));
    const url = `${BUSINESS.siteUrl}/blog/${post.slug}`;

    return (
        <>
            <JsonLd
                data={{
                    "@context": "https://schema.org",
                    "@type": "BlogPosting",
                    headline: post.title,
                    description: post.excerpt,
                    image: `${BUSINESS.siteUrl}${post.photo}`,
                    datePublished: post.publishedAt,
                    dateModified: post.publishedAt,
                    wordCount,
                    articleSection: post.category,
                    mainEntityOfPage: { "@type": "WebPage", "@id": url },
                    author: { "@type": "Organization", name: BUSINESS.name, url: BUSINESS.siteUrl },
                    publisher: {
                        "@type": "Organization",
                        name: BUSINESS.name,
                        logo: { "@type": "ImageObject", url: `${BUSINESS.siteUrl}/images/marketing/brand/logo.png` },
                    },
                }}
            />
            <Navbar />
            <main>
                <PageHero
                    eyebrow={post.category}
                    title={post.title}
                    description={post.excerpt}
                    breadcrumbs={[
                        { label: "Latest Insights", href: "/blog" },
                        { label: post.title, href: `/blog/${post.slug}` },
                    ]}
                />

                <div className="mx-auto grid max-w-[1180px] gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[1fr_280px]">
                    <article className="min-w-0">
                        <div className="relative mb-8 aspect-[16/9] overflow-hidden rounded-2xl">
                            <Image src={post.photo} alt={post.title} fill sizes="(min-width: 1024px) 820px, 100vw" className="object-cover" priority />
                        </div>
                        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-body-2">
                            <span>
                                Published{" "}
                                <time dateTime={post.publishedAt}>
                                    {new Date(post.publishedAt).toLocaleDateString("en-AU", { day: "numeric", month: "long", year: "numeric" })}
                                </time>
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{readingMinutes} min read</span>
                            <span aria-hidden="true">·</span>
                            <span>By {BUSINESS.name}</span>
                        </p>

                        <aside aria-labelledby="takeaways-heading" className="mt-8 rounded-2xl border border-brand-2/25 bg-brand-2/5 p-6">
                            <h2 id="takeaways-heading" className="text-lg font-semibold text-ink">Key takeaways</h2>
                            <ul className="mt-3 flex flex-col gap-2">
                                {post.keyTakeaways.map((point) => (
                                    <li key={point} className="flex gap-2 text-body-2">
                                        <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-brand-2" aria-hidden="true" />
                                        {point}
                                    </li>
                                ))}
                            </ul>
                        </aside>

                        <div className="mt-10 flex flex-col gap-10">
                            {post.body.map((section) => (
                                <section key={section.heading} id={sectionId(section.heading)} className="scroll-mt-28">
                                    <h2 className="text-2xl font-semibold tracking-tight text-ink sm:text-3xl">{section.heading}</h2>
                                    {section.paragraphs.map((paragraph) => (
                                        <p key={paragraph.slice(0, 40)} className="mt-4 leading-relaxed text-body-2">
                                            {paragraph}
                                        </p>
                                    ))}
                                    {section.bullets && (
                                        <ul className="mt-4 flex flex-col gap-2 pl-1">
                                            {section.bullets.map((bullet) => (
                                                <li key={bullet} className="flex gap-3 leading-relaxed text-body-2">
                                                    <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-brand-2" />
                                                    {bullet}
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </section>
                            ))}
                        </div>

                        <div className="mt-12 flex flex-col items-start gap-5 rounded-2xl bg-ink p-8 text-white sm:flex-row sm:items-center sm:justify-between">
                            <div>
                                <p className="text-xl font-semibold">Need help with {service ? service.name.toLowerCase() : "your facility"}?</p>
                                <p className="mt-1 text-sm text-white/70">Talk to our team about a tailored program for your site.</p>
                            </div>
                            <div className="flex flex-wrap gap-3">
                                {service && (
                                    <Link
                                        href={`/services/${service.slug}`}
                                        className="rounded-full border border-white/25 px-5 py-3 text-sm font-medium transition-colors hover:bg-white hover:text-ink"
                                    >
                                        View {service.name}
                                    </Link>
                                )}
                                <QuoteButton href="/contact">Request a Free Quote</QuoteButton>
                            </div>
                        </div>
                    </article>

                    <aside className="flex flex-col gap-8 lg:sticky lg:top-28 lg:self-start">
                        <nav aria-labelledby="toc-heading" className="rounded-2xl border border-line p-6">
                            <h2 id="toc-heading" className="text-sm font-semibold tracking-wide text-ink uppercase">In this article</h2>
                            <ol className="mt-4 flex flex-col gap-2.5 text-sm">
                                {post.body.map((section) => (
                                    <li key={section.heading}>
                                        <a href={`#${sectionId(section.heading)}`} className="text-body-2 hover:text-brand-2">
                                            {section.heading}
                                        </a>
                                    </li>
                                ))}
                            </ol>
                        </nav>

                        <nav aria-labelledby="related-heading" className="flex flex-col gap-3">
                            <h2 id="related-heading" className="text-sm font-semibold tracking-wide text-ink uppercase">More insights</h2>
                            {related.map((r) => (
                                <Link
                                    key={r.slug}
                                    href={`/blog/${r.slug}`}
                                    className="rounded-xl border border-line-2 p-4 text-sm text-ink transition-colors hover:border-brand-2 hover:text-brand-2"
                                >
                                    <span className="block text-xs text-body-2">{r.category}</span>
                                    {r.title}
                                </Link>
                            ))}
                        </nav>
                    </aside>
                </div>
            </main>
            <Footer />
        </>
    );
}

function sectionId(heading: string): string {
    return heading
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
}

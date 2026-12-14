import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { BLOG_POSTS } from "@/lib/constants/blog";
import { SectionTag } from "../SectionTag";
import { QuoteButton } from "../QuoteButton";
import { revealDelay } from "../reveal";

export function BlogTeaser() {
    return (
        <section aria-labelledby="blog-teaser-heading" className="bg-surface-muted">
            <div className="mx-auto max-w-[1368px] px-5 py-20 sm:px-8 lg:py-28">
                <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end" data-reveal>
                    <div className="flex flex-col gap-4">
                        <SectionTag>Latest Insights</SectionTag>
                        <h2 id="blog-teaser-heading" className="max-w-xl text-3xl font-semibold tracking-tight text-ink sm:text-5xl">
                            Commercial Cleaning Guides &amp; <span className="text-brand-2">Industry Insights</span>
                        </h2>
                    </div>
                    <QuoteButton href="/blog" icon={ChevronRight}>
                        View All Articles
                    </QuoteButton>
                </div>

                <ul className="mt-12 grid gap-6 md:grid-cols-2">
                    {BLOG_POSTS.map((post, i) => (
                        <li key={post.slug} data-reveal style={revealDelay((i % 2) * 140)}>
                            <Link
                                href={`/blog/${post.slug}`}
                                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-line-2 bg-white transition-[box-shadow,translate] duration-500 hover:-translate-y-1 hover:shadow-[0_28px_50px_-28px_rgba(46,46,46,0.45)] sm:flex-row"
                            >
                                <div className="relative aspect-[16/9] w-full shrink-0 overflow-hidden sm:aspect-auto sm:w-2/5">
                                    <Image
                                        src={post.photo}
                                        alt={post.title}
                                        fill
                                        sizes="(min-width: 768px) 20vw, 100vw"
                                        className="object-cover transition-transform duration-700 group-hover:scale-110"
                                    />
                                    <span className="absolute top-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs font-medium text-ink backdrop-blur">
                                        {post.category}
                                    </span>
                                </div>
                                <div className="flex flex-1 flex-col justify-between gap-6 p-6">
                                    <div className="flex flex-col gap-3">
                                        <time dateTime={post.publishedAt} className="text-sm text-body-2">
                                            {new Date(post.publishedAt).toLocaleDateString("en-AU", { day: "2-digit", month: "short", year: "numeric" })}
                                        </time>
                                        <h3 className="text-xl font-semibold text-ink transition-colors group-hover:text-brand-2">{post.title}</h3>
                                        <p className="line-clamp-2 text-sm text-body-2">{post.excerpt}</p>
                                    </div>
                                    <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-line-2 px-4 py-2 text-sm text-body-2 transition-colors group-hover:border-brand-2 group-hover:bg-brand-2 group-hover:text-white">
                                        Read full article
                                        <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" aria-hidden="true" />
                                    </span>
                                </div>
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
}

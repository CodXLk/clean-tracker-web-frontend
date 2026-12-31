"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore, type TransitionEvent } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { cn } from "@/lib/utils/cn";

export interface ShowcaseCard {
    src: string;
    title: string;
    description?: string;
    href: string;
    /** CSS object-position that keeps the subject in frame. */
    focus?: string;
}

const INTERVAL_MS = 4000;

function subscribeReducedMotion(onChange: () => void) {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
}

/**
 * Cards glide in from the right one at a time. The list is rendered twice so the loop is seamless:
 * after sliding onto the first clone, the track snaps back to the original without animating.
 */
export function ShowcaseSlider({ cards }: { cards: ShowcaseCard[] }) {
    const count = cards.length;
    const loop = count > 1;
    const items = loop ? [...cards, ...cards] : cards;

    const [index, setIndex] = useState(0);
    const [animate, setAnimate] = useState(true);
    const [step, setStep] = useState(0);
    const [userPlaying, setUserPlaying] = useState<boolean | null>(null);
    const [hovered, setHovered] = useState(false);
    const [nearView, setNearView] = useState(false);
    const trackRef = useRef<HTMLUListElement>(null);
    const touchStartX = useRef<number | null>(null);

    const reducedMotion = useSyncExternalStore(
        subscribeReducedMotion,
        () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        () => false,
    );
    const playing = userPlaying ?? !reducedMotion;
    const autoplay = playing && !hovered && loop;
    const current = ((index % count) + count) % count;

    // One "step" = card width + gap, re-measured whenever the track resizes (fires once on observe).
    useEffect(() => {
        const track = trackRef.current;
        if (!track) return;
        const observer = new ResizeObserver(() => {
            const [first, second] = Array.from(track.children) as HTMLElement[];
            if (first) setStep(second ? second.offsetLeft - first.offsetLeft : first.offsetWidth);
        });
        observer.observe(track);
        return () => observer.disconnect();
    }, []);

    // Off-screen slides never count as "near" for native lazy loading, so each one would slide in blank.
    // Load them all once the slider itself is about to scroll into view.
    useEffect(() => {
        const track = trackRef.current;
        if (!track) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting) return;
                setNearView(true);
                observer.disconnect();
            },
            { rootMargin: "800px 0px" },
        );
        observer.observe(track);
        return () => observer.disconnect();
    }, []);

    function next() {
        if (!loop) return;
        if (reducedMotion) return setIndex((i) => (i + 1) % count);
        setAnimate(true);
        setIndex((i) => i + 1);
    }

    function prev() {
        if (!loop) return;
        if (reducedMotion) return setIndex((i) => (i - 1 + count) % count);
        if (index > 0) {
            setAnimate(true);
            setIndex(index - 1);
            return;
        }
        // Jump (unanimated) to the matching clone, then slide back one card.
        setAnimate(false);
        setIndex(count);
        requestAnimationFrame(() =>
            requestAnimationFrame(() => {
                setAnimate(true);
                setIndex(count - 1);
            }),
        );
    }

    function goTo(target: number) {
        setAnimate(!reducedMotion);
        setIndex(target);
    }

    function handleTransitionEnd(e: TransitionEvent<HTMLUListElement>) {
        if (e.target !== e.currentTarget || e.propertyName !== "transform") return;
        if (index >= count) {
            setAnimate(false);
            setIndex(index - count);
        }
    }

    return (
        <div
            role="region"
            aria-roledescription="carousel"
            aria-label="Our cleaning services and work"
            tabIndex={0}
            onKeyDown={(e) => {
                if (e.key === "ArrowLeft") prev();
                if (e.key === "ArrowRight") next();
            }}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocus={() => setHovered(true)}
            onBlur={() => setHovered(false)}
            className="flex flex-col gap-8 rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-brand-2 focus-visible:ring-offset-4"
        >
            {/* Clip only the left edge: cards that have slid out disappear, upcoming ones bleed off the right. */}
            <div className="[clip-path:inset(-60px_-100vw_-60px_0)]">
            <ul
                ref={trackRef}
                aria-live={autoplay ? "off" : "polite"}
                onTransitionEnd={handleTransitionEnd}
                onTouchStart={(e) => (touchStartX.current = e.touches[0].clientX)}
                onTouchEnd={(e) => {
                    if (touchStartX.current === null) return;
                    const delta = e.changedTouches[0].clientX - touchStartX.current;
                    if (Math.abs(delta) > 50) {
                        if (delta < 0) next();
                        else prev();
                    }
                    touchStartX.current = null;
                }}
                className="flex touch-pan-y gap-5"
                style={{
                    transform: `translate3d(${-index * step}px, 0, 0)`,
                    transition: animate ? "transform 800ms cubic-bezier(0.65, 0, 0.35, 1)" : "none",
                }}
            >
                {items.map((card, i) => {
                    const clone = i >= count;
                    const position = i % count;
                    const isCurrent = position === current;
                    return (
                        <li
                            key={`${card.src}-${i}`}
                            aria-hidden={clone || undefined}
                            role={clone ? undefined : "group"}
                            aria-roledescription={clone ? undefined : "slide"}
                            aria-label={clone ? undefined : `${position + 1} of ${count}: ${card.title}`}
                            className="w-[82%] shrink-0 sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]"
                        >
                            <Link
                                href={card.href}
                                tabIndex={clone ? -1 : undefined}
                                className={cn(
                                    "group relative block aspect-[4/5] overflow-hidden rounded-3xl bg-ink ring-1 transition-[box-shadow,translate] duration-500 hover:-translate-y-1.5 sm:aspect-[5/6]",
                                    isCurrent
                                        ? "shadow-[0_30px_60px_-30px_rgba(240,133,25,0.7)] ring-brand-2/60"
                                        : "shadow-[0_24px_48px_-28px_rgba(46,46,46,0.5)] ring-black/5",
                                )}
                            >
                                <Image
                                    src={card.src}
                                    alt={`${card.title} — Primeway Property Services`}
                                    fill
                                    loading={nearView ? "eager" : "lazy"}
                                    sizes="(min-width: 1368px) 420px, (min-width: 1024px) 31vw, (min-width: 640px) 46vw, 76vw"
                                    className="object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-110"
                                    style={{ objectPosition: card.focus }}
                                />
                                <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />
                                <div
                                    aria-hidden="true"
                                    className="absolute inset-0 bg-gradient-to-t from-brand-2/50 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                                />

                                <span
                                    aria-hidden="true"
                                    className="absolute top-4 right-4 flex size-11 items-center justify-center rounded-full bg-white text-brand-2 transition-all duration-500 group-hover:rotate-45 group-hover:bg-brand-2 group-hover:text-white"
                                >
                                    <ArrowUpRight size={20} />
                                </span>

                                <div className="absolute inset-x-0 bottom-0 flex flex-col gap-2 p-6 text-white">
                                    <span aria-hidden="true" className="h-1 w-10 rounded-full bg-brand-2 transition-all duration-500 group-hover:w-20" />
                                    <h3 className="text-xl font-semibold tracking-tight text-balance sm:text-2xl">{card.title}</h3>
                                    {card.description && (
                                        <p className="line-clamp-2 text-sm text-white/75 transition-colors group-hover:text-white">{card.description}</p>
                                    )}
                                </div>
                            </Link>
                        </li>
                    );
                })}
            </ul>
            </div>

            {loop && (
                <div className="flex items-center gap-5">
                    <div className="flex flex-1 items-center gap-1 sm:gap-1.5">
                        {cards.map((card, i) => (
                            <button
                                key={card.src}
                                type="button"
                                onClick={() => goTo(i)}
                                aria-label={`Show ${card.title}`}
                                aria-current={i === current ? "true" : undefined}
                                className="flex h-8 flex-1 items-center rounded-full focus-visible:outline-2 focus-visible:outline-brand-2"
                            >
                                <span className="relative block h-1.5 w-full overflow-hidden rounded-full bg-line">
                                {i === current && (
                                    // The active bar's animation drives autoplay, so pausing it pauses the timer exactly.
                                    <span
                                        key={current}
                                        onAnimationEnd={next}
                                        className="absolute inset-0 origin-left rounded-full bg-brand-2"
                                        style={{
                                            animation: `slide-progress ${INTERVAL_MS}ms linear forwards`,
                                            animationPlayState: autoplay ? "running" : "paused",
                                        }}
                                    />
                                )}
                                {i < current && <span className="absolute inset-0 rounded-full bg-brand-2/40" />}
                                </span>
                            </button>
                        ))}
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                        <button
                            type="button"
                            onClick={() => setUserPlaying(!playing)}
                            aria-label={playing ? "Pause slideshow" : "Play slideshow"}
                            className="hidden size-11 items-center justify-center rounded-full border border-line text-ink transition-colors hover:border-brand-2 hover:text-brand-2 sm:flex"
                        >
                            {playing ? <Pause size={16} aria-hidden="true" /> : <Play size={16} aria-hidden="true" />}
                        </button>
                        <button
                            type="button"
                            onClick={prev}
                            aria-label="Previous"
                            className="flex size-11 items-center justify-center rounded-full border border-line text-ink transition-colors hover:border-brand-2 hover:text-brand-2"
                        >
                            <ChevronLeft size={20} aria-hidden="true" />
                        </button>
                        <button
                            type="button"
                            onClick={next}
                            aria-label="Next"
                            className="flex size-11 items-center justify-center rounded-full bg-brand-2 text-white transition-colors hover:bg-brand-2-dark"
                        >
                            <ChevronRight size={20} aria-hidden="true" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}

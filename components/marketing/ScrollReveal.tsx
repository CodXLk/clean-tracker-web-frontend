"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Mounted by the marketing Footer. Watches every `[data-reveal]` element and sets `data-revealed`
 * when it scrolls into view, so sections stay server components and only carry attributes.
 */
export function ScrollReveal() {
    const pathname = usePathname();

    useEffect(() => {
        const elements = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]:not([data-revealed])"));
        if (!("IntersectionObserver" in window)) {
            elements.forEach((el) => el.setAttribute("data-revealed", ""));
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                for (const entry of entries) {
                    if (!entry.isIntersecting) continue;
                    entry.target.setAttribute("data-revealed", "");
                    observer.unobserve(entry.target);
                }
            },
            { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
        );

        elements.forEach((el) => observer.observe(el));
        return () => observer.disconnect();
    }, [pathname]);

    return (
        // Reveal content starts hidden; without JavaScript it must simply be visible.
        <noscript>
            <style>{`[data-reveal]{opacity:1!important;transform:none!important}`}</style>
        </noscript>
    );
}

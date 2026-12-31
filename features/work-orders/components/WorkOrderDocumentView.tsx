"use client";

import { useState } from "react";
import { Download, ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils/cn";

/** Opens the PDF itself in a new tab, or saves it. `path` is the PDF's address in this app. */
export function PdfLinks({ path, fileName, className }: { path: string; fileName?: string | null; className: string }) {
  const name = fileName ?? "the PDF";
  return (
    <>
      <a href={`${path}${path.includes("?") ? "&" : "?"}view=1`} target="_blank" rel="noopener" aria-label={`View ${name} in a new tab`} className={className}>
        <ExternalLink size={15} aria-hidden="true" /> View PDF
      </a>
      <a href={path} download={fileName ?? true} aria-label={`Download ${name}`} className={className}>
        <Download size={15} aria-hidden="true" /> Download PDF
      </a>
    </>
  );
}

/** An email as the client sees it. Sandboxed, so nothing in it can run or reach this page. */
export function EmailFrame({ html }: { html: string }) {
  return (
    <iframe
      title="Email preview"
      sandbox="allow-popups"
      srcDoc={html}
      className="h-[36vh] min-h-64 w-full rounded-xl border border-line bg-[#eef2f5]"
    />
  );
}

/** A PDF's pages as pictures, which every phone and browser can show. */
export function DocumentPages({ count, label, src }: { count: number; label: string; src: (page: number) => string }) {
  return (
    <div
      tabIndex={0}
      role="group"
      aria-label={`${label}, ${count} page${count === 1 ? "" : "s"}`}
      className="flex max-h-[46vh] flex-col gap-4 overflow-y-auto rounded-xl border border-line bg-grey-200 p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:p-5"
    >
      {Array.from({ length: count }, (_, i) => (
        <Page key={src(i + 1)} src={src(i + 1)} alt={`${label}, page ${i + 1} of ${count}`} />
      ))}
    </div>
  );
}

function Page({ src, alt }: { src: string; alt: string }) {
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");
  if (state === "failed") {
    return <p role="alert" className="rounded bg-white p-6 text-center text-sm text-error">This page couldn&apos;t be shown. Use View PDF or Download PDF above.</p>;
  }
  return (
    // The size keeps an A4 page's space while it loads.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={alt}
      width={1075}
      height={1520}
      onLoad={() => setState("ready")}
      onError={() => setState("failed")}
      className={cn("h-auto w-full bg-white shadow-sm", state === "loading" && "animate-pulse")}
    />
  );
}

"use client";

import { useState } from "react";

/** A cleaner's photo on a site's public page, or their initials when there is none this browser can show. */
export function CleanerPhoto({ src, firstName, lastName }: { src: string | null; firstName: string; lastName: string }) {
  const [failed, setFailed] = useState(false);

  // The photo may already have failed before this page became interactive.
  function checkFailed(image: HTMLImageElement | null) {
    if (image?.complete && image.naturalWidth === 0) setFailed(true);
  }

  return (
    <span className="relative flex size-24 items-center justify-center overflow-hidden rounded-full bg-white text-3xl font-semibold text-ink ring-4 ring-white sm:size-36 sm:text-4xl sm:ring-[6px]">
      {src && !failed ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={checkFailed} src={src} alt={`${firstName} ${lastName}`.trim()} width={144} height={144} className="size-full object-cover" onError={() => setFailed(true)} />
      ) : (
        <span aria-hidden="true" className="flex size-full items-center justify-center bg-surface-muted">
          {`${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase() || "?"}
        </span>
      )}
    </span>
  );
}

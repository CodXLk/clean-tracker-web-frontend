import { cache } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SitePageContact, SitePageFooter, SitePageHeader, SitePublicPageView } from "@/features/site-public-page/components/SitePublicPageView";
import { SitePublicPageSchema, type SitePublicPage } from "@/features/site-public-page/schemas/sitePublicPage.schema";
import { callBackend } from "@/lib/api/backend";
import { BACKEND } from "@/lib/api/endpoints";

/** Null when there is no such page or it is turned off; "unavailable" when it couldn't be loaded right now. */
const loadPage = cache(async (code: string): Promise<SitePublicPage | null | "unavailable"> => {
  try {
    const result = await callBackend(BACKEND.publicSite.sitePage(code), { auth: false });
    if (result.status === 404) return null;
    if (!result.ok) return "unavailable";
    return SitePublicPageSchema.parse((result.json as { data?: unknown } | null)?.data);
  } catch (error) {
    console.error("Public site page failed:", error instanceof Error ? error.message : error);
    return "unavailable";
  }
});

/** Only for people at the site who scan its QR code, so search engines are told to leave it out. */
export async function generateMetadata({ params }: PageProps<"/site/[code]">): Promise<Metadata> {
  const page = await loadPage((await params).code);
  return {
    title: page && page !== "unavailable" ? page.siteName : "Site page",
    description: "Who cleans this site, the safety data sheets of the chemicals used, and how to contact us.",
    robots: { index: false, follow: false },
    // The address is the key to the page; don't pass it on to other websites.
    referrer: "no-referrer",
  };
}

export default async function SitePage({ params }: PageProps<"/site/[code]">) {
  const { code } = await params;
  const page = await loadPage(code);
  if (page === null) notFound();
  if (page !== "unavailable") return <SitePublicPageView code={code} page={page} />;
  return (
    <div className="flex flex-1 flex-col bg-white">
      <SitePageHeader />
      <main className="flex flex-1 flex-col justify-center">
        <p role="alert" className="mx-auto mt-10 max-w-lg px-5 text-center text-lg text-ink">
          This page can&apos;t be loaded right now. Please try again in a few minutes, or contact us.
        </p>
        <SitePageContact />
      </main>
      <SitePageFooter />
    </div>
  );
}

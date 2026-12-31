import { SitePageContact, SitePageFooter, SitePageHeader } from "@/features/site-public-page/components/SitePublicPageView";

/** An address that was mistyped, or a page that has been turned off. */
export default function SitePageNotFound() {
  return (
    <div className="flex flex-1 flex-col bg-white">
      <SitePageHeader />
      <main className="flex flex-1 flex-col justify-center">
        <h1 className="mx-auto mt-10 max-w-lg px-5 text-center text-2xl font-semibold text-ink">This site page isn&apos;t available</h1>
        <p className="mx-auto mt-2 max-w-lg px-5 text-center text-body-2">It may have been turned off, or the address is incomplete. We&apos;re happy to help by phone or email.</p>
        <SitePageContact />
      </main>
      <SitePageFooter />
    </div>
  );
}

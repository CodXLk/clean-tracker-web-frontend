import { NextRequest } from "next/server";
import { proxyFile } from "@/lib/api/file";
import { BACKEND } from "@/lib/api/endpoints";

/** Open to everyone: the backend only returns photos of the cleaners on this site's page. */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/public-sites/[code]/photos/[cleanerId]">) {
  const { code, cleanerId } = await ctx.params;
  return proxyFile(BACKEND.publicSite.sitePhoto(code, cleanerId), { auth: false, cacheControl: "private, max-age=300" });
}

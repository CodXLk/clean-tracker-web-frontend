import { NextRequest } from "next/server";
import { proxyFile } from "@/lib/api/file";
import { BACKEND } from "@/lib/api/endpoints";

/** Open to everyone: a safety data sheet on this site's page. `view` opens it instead of saving it. */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/public-sites/[code]/sheets/[sheetId]">) {
  const { code, sheetId } = await ctx.params;
  return proxyFile(BACKEND.publicSite.siteSheet(code, sheetId), { auth: false, view: request.nextUrl.searchParams.has("view") });
}

import { NextRequest } from "next/server";
import { proxyBackend } from "@/lib/api/backend";
import { proxyFile } from "@/lib/api/file";
import { BACKEND } from "@/lib/api/endpoints";

/** The site's public page; `file=qr` returns its QR code and `file=poster` the poster to print. */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/sites/[id]/public-page">) {
  const { id } = await ctx.params;
  const file = request.nextUrl.searchParams.get("file");
  if (file === "qr") return proxyFile(BACKEND.sites.publicPageQr(id));
  if (file === "poster") return proxyFile(BACKEND.sites.publicPagePoster(id));
  return proxyBackend(BACKEND.sites.publicPage(id));
}

export async function PUT(request: NextRequest, ctx: RouteContext<"/api/sites/[id]/public-page">) {
  const { id } = await ctx.params;
  return proxyBackend(BACKEND.sites.publicPage(id), { method: "PUT", body: await request.json() });
}

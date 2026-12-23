import { NextRequest } from "next/server";
import { proxyBackend } from "@/lib/api/backend";
import { BACKEND } from "@/lib/api/endpoints";

type Ctx = RouteContext<"/api/site-amounts/[siteId]">;

export async function GET(_request: NextRequest, ctx: Ctx) {
  const { siteId } = await ctx.params;
  return proxyBackend(BACKEND.siteAmounts.site(siteId), { method: "GET" });
}

export async function PUT(request: NextRequest, ctx: Ctx) {
  const { siteId } = await ctx.params;
  const body = await request.json().catch(() => ({}));
  return proxyBackend(BACKEND.siteAmounts.site(siteId), { method: "PUT", body });
}

export async function DELETE(request: NextRequest, ctx: Ctx) {
  const { siteId } = await ctx.params;
  return proxyBackend(`${BACKEND.siteAmounts.site(siteId)}${request.nextUrl.search}`, { method: "DELETE" });
}

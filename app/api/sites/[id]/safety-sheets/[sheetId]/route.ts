import { NextRequest } from "next/server";
import { proxyBackend } from "@/lib/api/backend";
import { proxyFile } from "@/lib/api/file";
import { BACKEND } from "@/lib/api/endpoints";

type Ctx = RouteContext<"/api/sites/[id]/safety-sheets/[sheetId]">;

export async function GET(request: NextRequest, ctx: Ctx) {
  const { id, sheetId } = await ctx.params;
  return proxyFile(BACKEND.sites.safetySheet(id, sheetId), { view: request.nextUrl.searchParams.has("view") });
}

export async function PUT(request: NextRequest, ctx: Ctx) {
  const { id, sheetId } = await ctx.params;
  return proxyBackend(BACKEND.sites.safetySheet(id, sheetId), { method: "PUT", body: await request.json() });
}

export async function DELETE(_request: NextRequest, ctx: Ctx) {
  const { id, sheetId } = await ctx.params;
  return proxyBackend(BACKEND.sites.safetySheet(id, sheetId), { method: "DELETE" });
}

import { NextRequest } from "next/server";
import { proxyUpload } from "@/lib/api/file";
import { BACKEND } from "@/lib/api/endpoints";

export async function POST(request: NextRequest, ctx: RouteContext<"/api/sites/[id]/safety-sheets">) {
  const { id } = await ctx.params;
  return proxyUpload(BACKEND.sites.safetySheets(id), await request.formData());
}

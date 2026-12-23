import { NextRequest, NextResponse } from "next/server";
import { proxyBackend } from "@/lib/api/backend";
import { BACKEND } from "@/lib/api/endpoints";

const TYPES = new Set(["income", "expense", "profit"]);

/** An income, expense or profit report (filters pass through as query parameters). */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/reports/[type]">) {
  const { type } = await ctx.params;
  if (!TYPES.has(type)) return NextResponse.json({ message: "Unknown report" }, { status: 404 });
  const params = request.nextUrl.searchParams.toString();
  const path = BACKEND.reports.report(type);
  return proxyBackend(params ? `${path}?${params}` : path, { method: "GET" });
}

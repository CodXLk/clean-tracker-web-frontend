import { NextRequest, NextResponse } from "next/server";
import { proxyBackend } from "@/lib/api/backend";
import { BACKEND } from "@/lib/api/endpoints";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const notFound = () => NextResponse.json({ message: "Expense not found" }, { status: 404 });

export async function PUT(request: NextRequest, ctx: RouteContext<"/api/reports/expenses/[id]">) {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return notFound();
  const body = await request.json().catch(() => ({}));
  return proxyBackend(BACKEND.reports.expense(id), { method: "PUT", body });
}

export async function DELETE(_request: NextRequest, ctx: RouteContext<"/api/reports/expenses/[id]">) {
  const { id } = await ctx.params;
  if (!UUID_RE.test(id)) return notFound();
  return proxyBackend(BACKEND.reports.expense(id), { method: "DELETE" });
}

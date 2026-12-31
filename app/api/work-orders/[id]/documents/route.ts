import { NextRequest } from "next/server";
import { proxyBackend } from "@/lib/api/backend";
import { BACKEND } from "@/lib/api/endpoints";

/** Sending waits for the mail server's answer. */
export const maxDuration = 60;

export async function GET(_request: NextRequest, ctx: RouteContext<"/api/work-orders/[id]/documents">) {
  const { id } = await ctx.params;
  return proxyBackend(BACKEND.workOrders.documents(id));
}

export async function POST(request: NextRequest, ctx: RouteContext<"/api/work-orders/[id]/documents">) {
  const { id } = await ctx.params;
  const body = await request.json().catch(() => ({}));
  return proxyBackend(BACKEND.workOrders.documents(id), { method: "POST", body });
}

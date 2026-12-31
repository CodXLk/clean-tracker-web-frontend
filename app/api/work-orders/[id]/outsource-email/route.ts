import { NextRequest } from "next/server";
import { proxyBackend } from "@/lib/api/backend";
import { BACKEND } from "@/lib/api/endpoints";

/** Sending waits for the mail server's answer. */
export const maxDuration = 60;

export async function POST(request: NextRequest, ctx: RouteContext<"/api/work-orders/[id]/outsource-email">) {
  const { id } = await ctx.params;
  const body = await request.json().catch(() => ({}));
  return proxyBackend(BACKEND.workOrders.outsourceEmail(id), { method: "POST", body });
}

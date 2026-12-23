import { NextRequest } from "next/server";
import { proxyBackend } from "@/lib/api/backend";
import { BACKEND } from "@/lib/api/endpoints";

export async function DELETE(_request: NextRequest, ctx: RouteContext<"/api/invoices/[id]/corrections/[correctionId]">) {
  const { id, correctionId } = await ctx.params;
  return proxyBackend(BACKEND.invoices.correction(id, correctionId), { method: "DELETE" });
}

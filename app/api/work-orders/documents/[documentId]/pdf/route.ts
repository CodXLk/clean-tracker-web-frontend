import { NextRequest } from "next/server";
import { proxyFile } from "@/lib/api/file";
import { BACKEND } from "@/lib/api/endpoints";

/** A sent document's PDF, or with `page=1` a picture of that page. */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/work-orders/documents/[documentId]/pdf">) {
  const { documentId } = await ctx.params;
  const query = request.nextUrl.searchParams;
  const page = query.get("page");
  if (page) return proxyFile(BACKEND.workOrders.documentPage(documentId, encodeURIComponent(page)));
  return proxyFile(BACKEND.workOrders.documentPdf(documentId), { view: query.has("view") });
}

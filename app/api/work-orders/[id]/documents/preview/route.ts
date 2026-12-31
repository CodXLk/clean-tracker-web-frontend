import { NextRequest } from "next/server";
import { proxyBackend } from "@/lib/api/backend";
import { proxyFile } from "@/lib/api/file";
import { BACKEND } from "@/lib/api/endpoints";
import { documentTypeParam } from "@/features/work-orders/lib/documentType";

/** What would be sent now; `file=pdf` returns its PDF and `page=1` a picture of that page. */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/work-orders/[id]/documents/preview">) {
  const { id } = await ctx.params;
  const query = request.nextUrl.searchParams;
  const type = documentTypeParam(query);
  const page = query.get("page");
  if (page) return proxyFile(BACKEND.workOrders.documentPreviewPage(id, type, encodeURIComponent(page)));
  if (query.get("file") === "pdf") return proxyFile(BACKEND.workOrders.documentPreviewPdf(id, type), { view: query.has("view") });
  return proxyBackend(BACKEND.workOrders.documentPreview(id, type));
}

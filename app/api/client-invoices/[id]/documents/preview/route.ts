import { NextRequest } from "next/server";
import { proxyBackend } from "@/lib/api/backend";
import { proxyFile } from "@/lib/api/file";
import { BACKEND } from "@/lib/api/endpoints";

/** What would be sent now; `file=pdf` returns its PDF and `page=1` a picture of that page. */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/client-invoices/[id]/documents/preview">) {
  const { id } = await ctx.params;
  const query = request.nextUrl.searchParams;
  const page = query.get("page");
  if (page) return proxyFile(BACKEND.clientInvoices.documentPreviewPage(id, encodeURIComponent(page)));
  if (query.get("file") === "pdf") return proxyFile(BACKEND.clientInvoices.documentPreviewPdf(id), { view: query.has("view") });
  return proxyBackend(BACKEND.clientInvoices.documentPreview(id));
}

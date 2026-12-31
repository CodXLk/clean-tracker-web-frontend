/** The `type` query of the document preview routes; anything unknown is treated as a quotation. */
export function documentTypeParam(params: URLSearchParams): "QUOTATION" | "INVOICE" | "OUTSOURCE_QUOTATION" {
  const type = params.get("type");
  return type === "INVOICE" || type === "OUTSOURCE_QUOTATION" ? type : "QUOTATION";
}

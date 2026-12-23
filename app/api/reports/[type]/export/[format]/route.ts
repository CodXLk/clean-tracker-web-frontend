import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AUTH_COOKIE } from "@/lib/constants";
import { BACKEND } from "@/lib/api/endpoints";

const TYPES = new Set(["income", "expense", "profit"]);
const FORMATS = new Set(["xlsx", "pdf"]);

/** Streams a report download (Excel or PDF) from the backend, passing its error message through on failure. */
export async function GET(request: NextRequest, ctx: RouteContext<"/api/reports/[type]/export/[format]">) {
  const { type, format } = await ctx.params;
  if (!TYPES.has(type) || !FORMATS.has(format)) {
    return NextResponse.json({ message: "Unknown report or format" }, { status: 404 });
  }
  const headers: Record<string, string> = { "x-api-key": process.env.SPRING_BOOT_API_KEY ?? "" };
  const token = (await cookies()).get(AUTH_COOKIE)?.value;
  if (token) headers["Authorization"] = `Bearer ${token}`;
  const params = request.nextUrl.searchParams.toString();
  try {
    const response = await fetch(
      `${process.env.SPRING_BOOT_API_URL}${BACKEND.reports.export(type, format)}${params ? `?${params}` : ""}`,
      { method: "GET", headers, cache: "no-store" },
    );
    if (!response.ok) {
      let message = "The report couldn't be downloaded.";
      try {
        const body = (await response.json()) as { message?: string };
        if (body?.message) message = body.message;
      } catch {
        // Not JSON: keep the friendly fallback.
      }
      return NextResponse.json({ message }, { status: response.status });
    }
    const out: Record<string, string> = {
      "Content-Type": response.headers.get("content-type") ?? "application/octet-stream",
      "Cache-Control": "no-store",
    };
    const disposition = response.headers.get("content-disposition");
    if (disposition) out["Content-Disposition"] = disposition;
    return new NextResponse(await response.arrayBuffer(), { status: 200, headers: out });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json({ message: `Backend unreachable: ${message}` }, { status: 502 });
  }
}

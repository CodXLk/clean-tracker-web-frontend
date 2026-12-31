// ⚠️ Server-only. Never import from a "use client" component.
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { AUTH_COOKIE } from "@/lib/constants";

interface FileOptions {
  /** The browser opens the file instead of saving it. */
  view?: boolean;
  /** Send the signed-in person's token. False for files anyone may open. */
  auth?: boolean;
  cacheControl?: string;
}

async function backendHeaders(auth: boolean): Promise<Record<string, string>> {
  const headers: Record<string, string> = { "x-api-key": process.env.SPRING_BOOT_API_KEY ?? "" };
  const token = auth ? (await cookies()).get(AUTH_COOKIE)?.value : undefined;
  if (token) headers["Authorization"] = `Bearer ${token}`;
  return headers;
}

/** Passes an uploaded form with files to the Spring backend, and its answer back. */
export async function proxyUpload(path: string, form: FormData): Promise<NextResponse> {
  try {
    const response = await fetch(`${process.env.SPRING_BOOT_API_URL}${path}`, {
      method: "POST",
      headers: await backendHeaders(true),
      body: form,
      cache: "no-store",
    });
    const body = (await response.json().catch(() => null)) as { data?: unknown; message?: string } | null;
    if (!response.ok) {
      return NextResponse.json({ message: body?.message ?? "The file couldn't be uploaded." }, { status: response.status });
    }
    return NextResponse.json(body?.data ?? null, { status: response.status });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json({ message: `Backend unreachable: ${message}` }, { status: 502 });
  }
}

/**
 * Passes a file (PDF, image) from the Spring backend through to the browser, or its error as `{ message }`.
 */
export async function proxyFile(path: string, options: FileOptions = {}): Promise<NextResponse> {
  const { view = false, auth = true, cacheControl = "no-store" } = options;
  try {
    const headers = await backendHeaders(auth);
    const response = await fetch(`${process.env.SPRING_BOOT_API_URL}${path}`, { headers, cache: "no-store" });
    if (!response.ok) {
      const body = (await response.json().catch(() => null)) as { message?: string } | null;
      return NextResponse.json({ message: body?.message ?? "The file couldn't be loaded." }, { status: response.status });
    }
    const out: Record<string, string> = {
      "Content-Type": response.headers.get("content-type") ?? "application/octet-stream",
      "Cache-Control": cacheControl,
    };
    const disposition = response.headers.get("content-disposition");
    if (disposition) out["Content-Disposition"] = view ? disposition.replace(/^attachment/i, "inline") : disposition;
    return new NextResponse(await response.arrayBuffer(), { status: 200, headers: out });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Internal Server Error";
    return NextResponse.json({ message: `Backend unreachable: ${message}` }, { status: 502 });
  }
}

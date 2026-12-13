import { NextResponse } from "next/server";
import { ContactSchema } from "@/features/contact/schemas/contact.schema";
import { callBackend } from "@/lib/api/backend";
import { BACKEND } from "@/lib/api/endpoints";

const WINDOW_MS = 10 * 60_000;
const MAX_PER_WINDOW = 5;
// Best-effort per-instance limit; the backend is still only reachable with the internal API key.
const hits = new Map<string, { start: number; count: number }>();

function rateLimited(ip: string): boolean {
  const now = Date.now();
  if (hits.size > 5_000) {
    for (const [key, entry] of hits) if (now - entry.start >= WINDOW_MS) hits.delete(key);
  }
  const entry = hits.get(ip);
  if (!entry || now - entry.start >= WINDOW_MS) {
    hits.set(ip, { start: now, count: 1 });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_PER_WINDOW;
}

function clientIp(request: Request): string {
  return (
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    request.headers.get("x-real-ip") ??
    "unknown"
  );
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Invalid contact form submission" }, { status: 400 });
  }

  const parsed = ContactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid contact form submission" }, { status: 400 });
  }

  const { website, ...enquiry } = parsed.data;
  // Bots get the normal success response so they don't learn to skip the honeypot.
  if (website) {
    return NextResponse.json({ message: "Thanks — we'll be in touch shortly!" }, { status: 200 });
  }

  if (rateLimited(clientIp(request))) {
    return NextResponse.json(
      { message: "Too many requests. Please wait a few minutes or call us directly." },
      { status: 429 },
    );
  }

  try {
    const result = await callBackend(BACKEND.publicSite.quoteRequests, {
      method: "POST",
      body: { ...enquiry, phone: enquiry.phone || undefined },
      auth: false,
    });
    if (!result.ok) {
      console.error(`Quote request forwarding failed with status ${result.status}`);
      return NextResponse.json(
        { message: "We couldn't send your request right now. Please try again or call us." },
        { status: 502 },
      );
    }
  } catch (error) {
    console.error("Quote request forwarding failed:", error instanceof Error ? error.message : error);
    return NextResponse.json(
      { message: "We couldn't send your request right now. Please try again or call us." },
      { status: 502 },
    );
  }

  return NextResponse.json({ message: "Thanks — we'll be in touch shortly!" }, { status: 200 });
}

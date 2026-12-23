import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

/** iPads identify themselves as a Mac. */
const APPLE_DEVICE = /iPhone|iPad|iPod|Macintosh/i;
const PIN = /^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/;

/**
 * "See location" in work order emails: opens a place in the device's own maps app (Apple Maps on iPhone, iPad and Mac,
 * Google Maps elsewhere). `ll` is the pin and `q` its name, or `q` alone is an address. It only ever leads to those two.
 */
export function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const pin = searchParams.get("ll")?.match(PIN);
  const ll = pin && Math.abs(Number(pin[1])) <= 90 && Math.abs(Number(pin[2])) <= 180 ? pin[0] : null;
  const q = searchParams.get("q")?.trim().slice(0, 300) || null;
  if (!ll && !q) return NextResponse.redirect(new URL("/", request.url));

  let target: URL;
  if (APPLE_DEVICE.test(request.headers.get("user-agent") ?? "")) {
    target = new URL("https://maps.apple.com/");
    if (ll) target.searchParams.set("ll", ll);
    target.searchParams.set("q", q ?? ll!);
  } else {
    target = new URL("https://www.google.com/maps/search/");
    target.searchParams.set("api", "1");
    target.searchParams.set("query", ll ?? q!);
  }
  const response = NextResponse.redirect(target);
  response.headers.set("Cache-Control", "no-store");
  return response;
}

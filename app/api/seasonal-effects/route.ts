import { NextRequest } from "next/server";
import { proxyBackend } from "@/lib/api/backend";
import { BACKEND } from "@/lib/api/endpoints";

export async function GET() {
  return proxyBackend(BACKEND.seasonalEffects, { method: "GET" });
}

export async function PUT(request: NextRequest) {
  return proxyBackend(BACKEND.seasonalEffects, { method: "PUT", body: await request.json() });
}

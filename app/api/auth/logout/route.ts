import { after, NextRequest, NextResponse } from "next/server";
import { callBackend } from "@/lib/api/backend";
import { BACKEND } from "@/lib/api/endpoints";
import { REFRESH_COOKIE } from "@/lib/constants";
import { clearAuthCookies } from "@/lib/auth/cookies";

export async function POST(request: NextRequest) {
  const refreshToken = request.cookies.get(REFRESH_COOKIE)?.value;

  // Revoke the refresh token on the backend after the response is sent, so signing out never
  // waits on the backend round-trip. The cookies are cleared either way.
  if (refreshToken) {
    after(async () => {
      try {
        await callBackend(BACKEND.auth.logout, { method: "POST", body: { refreshToken }, auth: false });
      } catch {
        // Best effort — the session is already gone from this browser.
      }
    });
  }

  const res = NextResponse.json({ message: "Logged out" }, { status: 200 });
  clearAuthCookies(res);
  return res;
}

import { NextResponse, type NextRequest } from "next/server";

const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
const API_BASE_URL = configuredApiUrl
  ? configuredApiUrl.endsWith("/api/v1")
    ? configuredApiUrl
    : `${configuredApiUrl}/api/v1`
  : undefined;

export async function POST(request: NextRequest) {
  const sessionToken = request.cookies.get("lms_session")?.value;
  let backendLogoutSucceeded = false;

  if (sessionToken && API_BASE_URL) {
    try {
      const upstreamResponse = await fetch(`${API_BASE_URL}/auth/logout`, {
        method: "POST",
        headers: {
          Accept: "application/json",
          Cookie: `lms_session=${sessionToken}`,
          Origin: request.headers.get("origin") ?? new URL(request.url).origin,
        },
        cache: "no-store",
      });
      backendLogoutSucceeded = upstreamResponse.ok;
    } catch {
      backendLogoutSucceeded = false;
    }
  }

  const response = NextResponse.json({
    message: "Signed out.",
    backendLogoutSucceeded,
  });
  response.cookies.set("lms_session", "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 0,
    expires: new Date(0),
  });

  return response;
}

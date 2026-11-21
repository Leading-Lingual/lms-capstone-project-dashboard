import { getCookieValue } from "@/lib/utils";
import { NextResponse } from "next/server";

const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
const API_BASE_URL = configuredApiUrl
  ? configuredApiUrl.endsWith("/api/v1")
    ? configuredApiUrl
    : `${configuredApiUrl}/api/v1`
  : undefined;

export async function POST(request: Request) {
  if (!API_BASE_URL) {
    return NextResponse.json(
      { message: "NEXT_PUBLIC_API_URL is not configured." },
      { status: 500 },
    );
  }

  try {
    const body = await request.json();
    const upstreamResponse = await fetch(`${API_BASE_URL}/auth/login`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Origin: request.headers.get("origin") ?? new URL(request.url).origin,
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    const data = await upstreamResponse.json().catch(() => ({}));
    const response = NextResponse.json(data, {
      status: upstreamResponse.status,
    });

    if (!upstreamResponse.ok) return response;

    const sessionCookie = upstreamResponse
      .headers.getSetCookie()
      .find((cookie) => cookie.startsWith("lms_session="));
    const sessionToken = getCookieValue(sessionCookie);

    if (sessionToken) {
      response.cookies.set("lms_session", sessionToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
    }

    return response;
  } catch (error) {
    console.error("AUTH LOGIN ROUTE ERROR:", error);
    return NextResponse.json(
      { message: "Unable to sign in. Please try again." },
      { status: 500 },
    );
  }
}

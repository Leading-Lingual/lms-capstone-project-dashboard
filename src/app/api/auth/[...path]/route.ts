import { getCookieValue } from "@/lib/utils";
import { NextResponse, type NextRequest } from "next/server";

const configuredApiUrl = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
const API_BASE_URL = configuredApiUrl
  ? configuredApiUrl.endsWith("/api/v1")
    ? configuredApiUrl
    : `${configuredApiUrl}/api/v1`
  : undefined;

async function forwardAuthRequest(
  request: NextRequest,
  context: RouteContext<"/api/auth/[...path]">,
) {
  if (!API_BASE_URL) {
    return NextResponse.json(
      { message: "NEXT_PUBLIC_API_URL is not configured." },
      { status: 500 },
    );
  }

  const { path } = await context.params;
  const targetUrl = new URL(`${API_BASE_URL}/auth/${path.join("/")}`);
  targetUrl.search = request.nextUrl.search;

  const headers = new Headers({
    Accept: request.headers.get("accept") ?? "application/json",
    Origin: request.headers.get("origin") ?? new URL(request.url).origin,
  });
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);

  const sessionToken = request.cookies.get("lms_session")?.value;
  if (sessionToken) headers.set("Cookie", `lms_session=${sessionToken}`);

  const hasBody = !["GET", "HEAD"].includes(request.method);
  const upstreamResponse = await fetch(targetUrl, {
    method: request.method,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
    cache: "no-store",
  });

  const responseHeaders = new Headers();
  const responseContentType = upstreamResponse.headers.get("content-type");
  if (responseContentType) {
    responseHeaders.set("Content-Type", responseContentType);
  }

  const response = new NextResponse(upstreamResponse.body, {
    status: upstreamResponse.status,
    headers: responseHeaders,
  });
  const refreshedCookie = upstreamResponse
    .headers.getSetCookie()
    .find((cookie) => cookie.startsWith("lms_session="));
  const refreshedSession = getCookieValue(refreshedCookie);

  if (refreshedSession) {
    response.cookies.set("lms_session", refreshedSession, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
  }

  return response;
}

export const GET = forwardAuthRequest;
export const POST = forwardAuthRequest;
export const PUT = forwardAuthRequest;
export const PATCH = forwardAuthRequest;
export const DELETE = forwardAuthRequest;

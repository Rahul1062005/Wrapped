import { NextResponse } from "next/server";
import { setSessionCookie, verifyDesktopHandoffToken } from "@/lib/auth";

function getOrigin(request: Request): string {
  const url = new URL(request.url);
  const proto =
    request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
  const host =
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    url.host;
  return `${proto}://${host}`;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = getOrigin(request);
  const token = url.searchParams.get("token");

  if (!token) {
    return NextResponse.redirect(`${origin}/?auth_error=google_failed`);
  }

  const verified = verifyDesktopHandoffToken(token);
  if (!verified) {
    return NextResponse.redirect(`${origin}/?auth_error=google_state`);
  }

  await setSessionCookie(verified.userId);
  return NextResponse.redirect(`${origin}/`);
}

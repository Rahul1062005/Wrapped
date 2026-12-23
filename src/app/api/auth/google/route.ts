import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

const OAUTH_STATE_COOKIE = "wrapped_google_oauth_state";
const OAUTH_CLIENT_COOKIE = "wrapped_google_oauth_client";

function getOrigin(request: Request): string {
  const url = new URL(request.url);
  const proto = request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host;
  return `${proto}://${host}`;
}

export async function GET(request: Request) {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  const origin = getOrigin(request);

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/?auth_error=google_not_configured`);
  }

  const state = crypto.randomBytes(24).toString("base64url");
  const reqUrl = new URL(request.url);
  const isDesktop = reqUrl.searchParams.get("client") === "desktop";
  const cookieStore = await cookies();
  cookieStore.set(OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 10, // 10 minutes
    secure: origin.startsWith("https://"),
  });
  if (isDesktop) {
    cookieStore.set(OAUTH_CLIENT_COOKIE, "desktop", {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 10,
      secure: origin.startsWith("https://"),
    });
  } else {
    cookieStore.delete(OAUTH_CLIENT_COOKIE);
  }

  const redirectUri = `${origin}/api/auth/google/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  });

  return NextResponse.redirect(
    `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`
  );
}

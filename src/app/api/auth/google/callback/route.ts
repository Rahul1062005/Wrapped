import crypto from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  createDesktopHandoffToken,
  hashPassword,
  normalizeIdentifier,
  setSessionCookie,
} from "@/lib/auth";
import { createUser, findUserByIdentifier } from "@/lib/db";

const OAUTH_STATE_COOKIE = "wrapped_google_oauth_state";
const OAUTH_CLIENT_COOKIE = "wrapped_google_oauth_client";

function getOrigin(request: Request): string {
  const url = new URL(request.url);
  const proto = request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
  const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host;
  return `${proto}://${host}`;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = getOrigin(request);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const errorParam = url.searchParams.get("error");

  const cookieStore = await cookies();
  const expectedState = cookieStore.get(OAUTH_STATE_COOKIE)?.value;
  const isDesktop = cookieStore.get(OAUTH_CLIENT_COOKIE)?.value === "desktop";
  cookieStore.delete(OAUTH_STATE_COOKIE);
  cookieStore.delete(OAUTH_CLIENT_COOKIE);

  if (errorParam || !code || !state || !expectedState) {
    return NextResponse.redirect(`${origin}/?auth_error=google_cancelled`);
  }

  const stateBuf = Buffer.from(state);
  const expBuf = Buffer.from(expectedState);
  if (stateBuf.length !== expBuf.length || !crypto.timingSafeEqual(stateBuf, expBuf)) {
    return NextResponse.redirect(`${origin}/?auth_error=google_state`);
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    return NextResponse.redirect(`${origin}/?auth_error=google_not_configured`);
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${origin}/?auth_error=google_token`);
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      return NextResponse.redirect(`${origin}/?auth_error=google_token`);
    }

    const profileRes = await fetch(
      "https://www.googleapis.com/oauth2/v3/userinfo",
      {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }
    );

    if (!profileRes.ok) {
      return NextResponse.redirect(`${origin}/?auth_error=google_profile`);
    }

    const profile = (await profileRes.json()) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
      given_name?: string;
    };

    if (!profile.email || profile.email_verified === false) {
      return NextResponse.redirect(`${origin}/?auth_error=google_email`);
    }

    const normalized = normalizeIdentifier(profile.email);
    if (!normalized || normalized.type !== "email") {
      return NextResponse.redirect(`${origin}/?auth_error=google_email`);
    }

    // Link automatically to an existing account with the same email, or create a new one
    let user = await findUserByIdentifier(normalized.identifier);
    let userId: string;
    if (!user) {
      const displayName =
        profile.given_name?.trim() ||
        profile.name?.trim() ||
        normalized.identifier.split("@")[0] ||
        "Friend";
      const randomPassword = crypto.randomBytes(32).toString("base64url");
      const created = await createUser({
        displayName,
        identifier: normalized.identifier,
        identifierType: "email",
        passwordHash: hashPassword(randomPassword),
      });
      userId = created.id;
    } else {
      userId = user.id;
    }

    if (isDesktop) {
      const handoff = createDesktopHandoffToken(userId);
      return NextResponse.redirect(
        `${origin}/auth/desktop?token=${encodeURIComponent(handoff)}`
      );
    }

    await setSessionCookie(userId);
    return NextResponse.redirect(`${origin}/`);
  } catch {
    return NextResponse.redirect(`${origin}/?auth_error=google_failed`);
  }
}

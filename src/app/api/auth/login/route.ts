import { NextResponse } from "next/server";
import {
  normalizeIdentifier,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";
import { findUserByIdentifier, toSafeUser } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      identifier?: string;
      password?: string;
    };

    const parsedId = normalizeIdentifier(body.identifier ?? "");
    const password = body.password ?? "";

    if (!parsedId || !password) {
      return NextResponse.json(
        { error: "Please enter your email or phone and password." },
        { status: 400 }
      );
    }

    const user = await findUserByIdentifier(parsedId.identifier);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email/phone or password." },
        { status: 401 }
      );
    }

    await setSessionCookie(user.id);

    return NextResponse.json({ user: toSafeUser(user) });
  } catch {
    return NextResponse.json(
      { error: "Sign in failed. Please try again." },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import {
  hashPassword,
  normalizeIdentifier,
  setSessionCookie,
} from "@/lib/auth";
import { createUser } from "@/lib/db";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      displayName?: string;
      identifier?: string;
      password?: string;
    };

    const displayName = (body.displayName ?? "").trim();
    const password = body.password ?? "";
    const parsedId = normalizeIdentifier(body.identifier ?? "");

    if (displayName.length < 2 || displayName.length > 40) {
      return NextResponse.json(
        { error: "Please enter what we should call you (2–40 characters)." },
        { status: 400 }
      );
    }

    if (!parsedId) {
      return NextResponse.json(
        { error: "Please enter a valid email address or phone number." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    const user = await createUser({
      displayName,
      identifier: parsedId.identifier,
      identifierType: parsedId.type,
      passwordHash: hashPassword(password),
    });

    await setSessionCookie(user.id);

    return NextResponse.json({ user }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message === "ACCOUNT_EXISTS") {
      return NextResponse.json(
        { error: "An account with this email or phone already exists." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Could not create account. Please try again." },
      { status: 500 }
    );
  }
}

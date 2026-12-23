import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import {
  createOrGetShareLink,
  getShareLinkForUserYear,
  revokeShareLink,
} from "@/lib/db";

function parseYear(raw: unknown): number | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 1980 || num > 2100) return null;
  return num;
}

export async function GET(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const year = parseYear(searchParams.get("year"));
  if (!year) {
    return NextResponse.json({ error: "Invalid year." }, { status: 400 });
  }

  const share = await getShareLinkForUserYear(userId, year);
  return NextResponse.json({ share });
}

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { year?: number };
    const year = parseYear(body.year);
    if (!year) {
      return NextResponse.json({ error: "Invalid year." }, { status: 400 });
    }

    const share = await createOrGetShareLink(userId, year);
    return NextResponse.json({ share }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Failed to create share link." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const year = parseYear(searchParams.get("year"));
  if (!year) {
    return NextResponse.json({ error: "Invalid year." }, { status: 400 });
  }

  await revokeShareLink(userId, year);
  return NextResponse.json({ ok: true });
}

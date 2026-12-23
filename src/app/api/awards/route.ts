import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import {
  createAwardForUser,
  deleteAwardForUser,
  getAwardsForUser,
} from "@/lib/socialDb";

export async function GET(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const yearParam = searchParams.get("year");
  const year = yearParam ? Number(yearParam) : undefined;
  const awards = await getAwardsForUser(
    userId,
    year && Number.isInteger(year) ? year : undefined
  );
  return NextResponse.json({ awards });
}

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      year?: number;
      awardName?: string;
      itemId?: string | null;
      note?: string;
    };

    const year = Number(body.year);
    if (!Number.isInteger(year) || !body.awardName?.trim()) {
      return NextResponse.json(
        { error: "Award name and year are required." },
        { status: 400 }
      );
    }

    const award = await createAwardForUser(userId, {
      year,
      awardName: body.awardName,
      itemId: body.itemId ?? null,
      note: body.note,
    });
    return NextResponse.json({ award }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Could not save award." },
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
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing award id." }, { status: 400 });
  }

  const ok = await deleteAwardForUser(userId, id);
  if (!ok) {
    return NextResponse.json({ error: "Award not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { addYearToUser } from "@/lib/db";

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { year?: number };
    const year = Number(body.year);

    if (!Number.isInteger(year) || year < 1980 || year > 2100) {
      return NextResponse.json(
        { error: "Please enter a valid year (1980–2100)." },
        { status: 400 }
      );
    }

    const user = await addYearToUser(userId, year);
    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user });
  } catch {
    return NextResponse.json(
      { error: "Failed to add year." },
      { status: 500 }
    );
  }
}

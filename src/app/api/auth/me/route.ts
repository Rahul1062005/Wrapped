import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { findUserById, getUserItemsForYear } from "@/lib/db";

export async function GET(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const user = await findUserById(userId);
  if (!user) {
    return NextResponse.json({ user: null }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const yearParam = Number(searchParams.get("year"));
  const targetYear =
    Number.isInteger(yearParam) && yearParam >= 1980 && yearParam <= 2100
      ? yearParam
      : user.activeYear;

  const items = await getUserItemsForYear(user.id, targetYear);

  return NextResponse.json({ user, items, year: targetYear });
}

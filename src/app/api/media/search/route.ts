import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { searchMedia } from "@/lib/mediaProviders";
import type { CategoryId } from "@/lib/types";

const VALID_CATEGORIES: CategoryId[] = [
  "movies",
  "series",
  "kdramas",
  "anime",
  "games",
];

export async function GET(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") as CategoryId | null;
  const q = searchParams.get("q") ?? "";

  if (!category || !VALID_CATEGORIES.includes(category)) {
    return NextResponse.json({ error: "Invalid category" }, { status: 400 });
  }

  if (!q.trim()) {
    return NextResponse.json({ results: [] });
  }

  try {
    const results = await searchMedia(category, q);
    return NextResponse.json({ results });
  } catch {
    return NextResponse.json(
      { error: "Media search failed. Please try again." },
      { status: 500 }
    );
  }
}

import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { fetchMediaDetails } from "@/lib/mediaProviders";
import type { CategoryId, MediaSource } from "@/lib/types";

export async function GET(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category") as CategoryId | null;
  const source = searchParams.get("source") as MediaSource | null;
  const externalId = searchParams.get("externalId") ?? "";

  if (!category || !source || !externalId) {
    return NextResponse.json(
      { error: "Missing category, source, or externalId" },
      { status: 400 }
    );
  }

  try {
    const details = await fetchMediaDetails(category, source, externalId);
    if (!details) {
      return NextResponse.json(
        { error: "Title details not found." },
        { status: 404 }
      );
    }
    return NextResponse.json({ details });
  } catch {
    return NextResponse.json(
      { error: "Failed to load media details." },
      { status: 500 }
    );
  }
}

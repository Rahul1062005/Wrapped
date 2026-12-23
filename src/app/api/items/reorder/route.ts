import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { reorderItemsForSection } from "@/lib/db";
import type { CategoryId, SectionKey } from "@/lib/types";

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      year?: number;
      category?: CategoryId;
      section?: SectionKey;
      orderedIds?: string[];
    };

    if (
      !body.year ||
      !body.category ||
      !body.section ||
      !Array.isArray(body.orderedIds)
    ) {
      return NextResponse.json(
        { error: "Invalid reorder payload." },
        { status: 400 }
      );
    }

    await reorderItemsForSection(
      userId,
      Number(body.year),
      body.category,
      body.section,
      body.orderedIds
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Failed to save order." },
      { status: 500 }
    );
  }
}

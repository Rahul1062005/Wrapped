import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { addItemForUser, getAllUserItems, getUserItemsForYear } from "@/lib/db";
import { extractYoutubeId, findYoutubeTrailerId } from "@/lib/mediaProviders";
import type { CategoryId, MediaSource, SectionKey } from "@/lib/types";

export async function GET(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  if (searchParams.get("all") === "true") {
    const items = await getAllUserItems(userId);
    return NextResponse.json({ items });
  }

  const year = Number(searchParams.get("year")) || new Date().getFullYear();
  const items = await getUserItemsForYear(userId, year);
  return NextResponse.json({ items });
}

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
      externalId?: string;
      source?: MediaSource;
      title?: string;
      releaseYear?: string;
      language?: string;
      subgenre?: string;
      creator?: string;
      genres?: string[];
      synopsis?: string;
      posterUrl?: string | null;
      backdropUrl?: string | null;
      cast?: Array<{ name: string; role: string; imageUrl?: string | null }>;
      trailerYoutubeId?: string | null;
      trailerUrl?: string | null;
      isRewatch?: boolean;
      personalNote?: string;
      memoryTag?: string;
      rating?: number | null;
      isTopPick?: boolean;
    };

    if (!body.title?.trim() || !body.category || !body.section || !body.year) {
      return NextResponse.json(
        { error: "Missing required item fields." },
        { status: 400 }
      );
    }

    let rating: number | null = null;
    if (typeof body.rating === "number" && Number.isFinite(body.rating)) {
      rating = Math.min(10, Math.max(0, Math.round(body.rating * 2) / 2));
    }

    let ytId =
      body.trailerYoutubeId || extractYoutubeId(body.trailerUrl) || null;
    if (!ytId && !body.trailerUrl?.trim()) {
      ytId = await findYoutubeTrailerId(
        body.title.trim(),
        body.releaseYear || String(body.year),
        body.category
      );
    }
    const trailerUrl =
      body.trailerUrl ||
      (ytId ? `https://www.youtube.com/watch?v=${ytId}` : null);

    const item = await addItemForUser(userId, {
      year: Number(body.year),
      category: body.category,
      section: body.section,
      externalId: body.externalId || body.title.trim().toLowerCase(),
      source: body.source || "manual",
      title: body.title.trim(),
      releaseYear: body.releaseYear || String(body.year),
      language: body.language,
      subgenre: body.subgenre,
      creator: body.creator,
      genres: Array.isArray(body.genres) ? body.genres : [],
      synopsis: body.synopsis?.trim() || "No synopsis available.",
      posterUrl: body.posterUrl ?? null,
      backdropUrl: body.backdropUrl ?? null,
      cast: Array.isArray(body.cast) ? body.cast : [],
      trailerYoutubeId: ytId,
      trailerUrl,
      isRewatch: Boolean(body.isRewatch),
      personalNote: body.personalNote?.trim() || undefined,
      memoryTag: body.memoryTag?.trim().slice(0, 80) || undefined,
      rating,
      isTopPick: Boolean(body.isTopPick),
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Could not save item." },
      { status: 500 }
    );
  }
}

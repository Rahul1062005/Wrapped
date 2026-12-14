import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import {
  deleteItemForUser,
  getItemByIdForUser,
  updateItemForUser,
} from "@/lib/db";
import { extractYoutubeId } from "@/lib/mediaProviders";
import type { SectionKey } from "@/lib/types";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const item = await getItemByIdForUser(userId, id);
  if (!item) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ item });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  try {
    const body = (await request.json()) as {
      trailerUrl?: string | null;
      personalNote?: string;
      isRewatch?: boolean;
      section?: SectionKey;
    };

    const updates: Parameters<typeof updateItemForUser>[2] = {};
    if (body.trailerUrl !== undefined) {
      const trimmed = body.trailerUrl?.trim() || null;
      const ytId = extractYoutubeId(trimmed);
      updates.trailerYoutubeId = ytId;
      updates.trailerUrl = ytId
        ? `https://www.youtube.com/watch?v=${ytId}`
        : trimmed;
    }
    if (body.personalNote !== undefined) {
      updates.personalNote = body.personalNote;
    }
    if (body.isRewatch !== undefined) {
      updates.isRewatch = body.isRewatch;
    }
    if (body.section !== undefined) {
      updates.section = body.section;
    }

    const updated = await updateItemForUser(userId, id, updates);
    if (!updated) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ item: updated });
  } catch {
    return NextResponse.json(
      { error: "Failed to update item." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const deleted = await deleteItemForUser(userId, id);
  if (!deleted) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

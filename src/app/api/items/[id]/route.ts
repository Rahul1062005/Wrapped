import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { getAllSections } from "@/lib/catalog";
import {
  deleteItemForUser,
  findUserById,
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
      memoryTag?: string | null;
      isRewatch?: boolean;
      section?: SectionKey;
      rating?: number | null;
      isTopPick?: boolean;
      sortOrder?: number;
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
      if (typeof body.personalNote !== "string") {
        return NextResponse.json(
          { error: "Invalid personal note." },
          { status: 400 }
        );
      }
      updates.personalNote = body.personalNote.trim();
    }
    if (body.memoryTag !== undefined) {
      if (body.memoryTag === null) {
        updates.memoryTag = "";
      } else if (typeof body.memoryTag === "string") {
        updates.memoryTag = body.memoryTag.trim().slice(0, 80);
      } else {
        return NextResponse.json(
          { error: "Invalid memory tag." },
          { status: 400 }
        );
      }
    }
    if (body.isRewatch !== undefined) {
      if (typeof body.isRewatch !== "boolean") {
        return NextResponse.json(
          { error: "Invalid rewatch value." },
          { status: 400 }
        );
      }
      updates.isRewatch = body.isRewatch;
    }
    if (body.rating !== undefined) {
      if (body.rating === null) {
        updates.rating = null;
      } else if (
        typeof body.rating === "number" &&
        Number.isFinite(body.rating) &&
        body.rating >= 0 &&
        body.rating <= 10
      ) {
        updates.rating = Math.round(body.rating * 2) / 2;
      } else {
        return NextResponse.json(
          { error: "Rating must be between 0 and 10." },
          { status: 400 }
        );
      }
    }
    if (body.isTopPick !== undefined) {
      if (typeof body.isTopPick !== "boolean") {
        return NextResponse.json(
          { error: "Invalid top pick value." },
          { status: 400 }
        );
      }
      updates.isTopPick = body.isTopPick;
    }
    if (body.sortOrder !== undefined) {
      if (typeof body.sortOrder !== "number" || !Number.isFinite(body.sortOrder)) {
        return NextResponse.json(
          { error: "Invalid sort order." },
          { status: 400 }
        );
      }
      updates.sortOrder = Math.round(body.sortOrder);
    }
    if (body.section !== undefined) {
      const [existing, user] = await Promise.all([
        getItemByIdForUser(userId, id),
        findUserById(userId),
      ]);
      if (!existing) {
        return NextResponse.json({ error: "Not found" }, { status: 404 });
      }
      const allSections = getAllSections(
        user?.preferences.sectionOverrides,
        user?.preferences.customSections
      );
      const targetSection = allSections.find(
        (s) =>
          s.key === body.section &&
          (!s.categories || s.categories.includes(existing.category))
      );
      if (!targetSection) {
        return NextResponse.json(
          { error: "Section is not valid for this category." },
          { status: 400 }
        );
      }
      updates.section = targetSection.key;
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

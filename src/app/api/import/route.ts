import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { importItemsForUser } from "@/lib/db";
import type { CategoryId, MediaSource, WrappedItem } from "@/lib/types";

function parseCsvRows(csv: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i];
    if (inQuotes) {
      if (ch === '"' && csv[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n") {
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else if (ch !== "\r") {
      field += ch;
    }
  }
  if (field || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

const VALID_CATEGORIES = new Set<CategoryId>([
  "movies",
  "series",
  "kdramas",
  "anime",
  "games",
]);

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      format?: "json" | "letterboxd";
      content?: string;
      defaultYear?: number;
    };

    if (!body.content || typeof body.content !== "string") {
      return NextResponse.json(
        { error: "No file content provided." },
        { status: 400 }
      );
    }

    const fallbackYear = Number(body.defaultYear) || new Date().getFullYear();
    const toImport: Array<Omit<WrappedItem, "id" | "userId" | "addedAt">> = [];

    if (body.format === "letterboxd") {
      const rows = parseCsvRows(body.content);
      if (rows.length < 2) {
        return NextResponse.json(
          { error: "CSV file appears empty." },
          { status: 400 }
        );
      }
      const header = rows[0].map((h) => h.trim().toLowerCase());
      const nameIdx = header.indexOf("name");
      const yearIdx = header.indexOf("year");
      const ratingIdx = header.indexOf("rating");
      const watchedDateIdx = header.indexOf("watched date");
      const dateIdx = header.indexOf("date");
      const reviewIdx = header.indexOf("review");
      const rewatchIdx = header.indexOf("rewatch");

      if (nameIdx === -1) {
        return NextResponse.json(
          { error: "Invalid Letterboxd CSV (missing Name column)." },
          { status: 400 }
        );
      }

      for (const cols of rows.slice(1)) {
        const title = cols[nameIdx]?.trim();
        if (!title) continue;
        const releaseYear = cols[yearIdx]?.trim() || String(fallbackYear);
        const rawDate =
          cols[watchedDateIdx]?.trim() || cols[dateIdx]?.trim() || "";
        const yearMatch = rawDate.match(/\b(19\d\d|20\d\d)\b/);
        const wrappedYear = yearMatch ? Number(yearMatch[1]) : fallbackYear;
        const rawRating = Number(cols[ratingIdx]);
        const rating =
          Number.isFinite(rawRating) && rawRating > 0
            ? Math.min(10, Math.round(rawRating * 2 * 2) / 2) // Letterboxd 0.5-5 -> 1-10
            : null;
        const isRewatch = (cols[rewatchIdx] ?? "").trim().toLowerCase() === "yes";
        const note = reviewIdx >= 0 ? cols[reviewIdx]?.trim() || undefined : undefined;
        const section =
          releaseYear === String(wrappedYear) ? "best-of-year" : "best-watched";

        toImport.push({
          year: wrappedYear,
          category: "movies",
          section,
          externalId: `letterboxd:${title.toLowerCase()}:${releaseYear}`,
          source: "manual",
          title,
          releaseYear,
          genres: [],
          synopsis: "Imported from Letterboxd CSV.",
          posterUrl: null,
          cast: [],
          isRewatch,
          personalNote: note,
          rating,
          isTopPick: false,
        });
      }
    } else {
      const parsed = JSON.parse(body.content) as {
        items?: Array<Partial<WrappedItem>>;
      };
      const items = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed.items)
        ? parsed.items
        : null;

      if (!items) {
        return NextResponse.json(
          { error: "Invalid JSON backup format (expected items array)." },
          { status: 400 }
        );
      }

      for (const raw of items) {
        if (!raw.title?.trim()) continue;
        const category: CategoryId = VALID_CATEGORIES.has(raw.category as CategoryId)
          ? (raw.category as CategoryId)
          : "movies";
        toImport.push({
          year: Number(raw.year) || fallbackYear,
          category,
          section: raw.section?.trim() || "best-of-year",
          externalId: raw.externalId || raw.title.trim().toLowerCase(),
          source: (raw.source as MediaSource) || "manual",
          title: raw.title.trim(),
          releaseYear: raw.releaseYear || String(raw.year || fallbackYear),
          language: raw.language,
          subgenre: raw.subgenre,
          creator: raw.creator,
          genres: Array.isArray(raw.genres) ? raw.genres : [],
          synopsis: raw.synopsis || "No synopsis available.",
          posterUrl: raw.posterUrl ?? null,
          backdropUrl: raw.backdropUrl ?? null,
          cast: Array.isArray(raw.cast) ? raw.cast : [],
          trailerYoutubeId: raw.trailerYoutubeId ?? null,
          trailerUrl: raw.trailerUrl ?? null,
          isRewatch: Boolean(raw.isRewatch),
          personalNote: raw.personalNote,
          rating:
            typeof raw.rating === "number" &&
            raw.rating >= 0 &&
            raw.rating <= 10
              ? raw.rating
              : null,
          isTopPick: false,
          sortOrder: typeof raw.sortOrder === "number" ? raw.sortOrder : undefined,
        });
      }
    }

    const result = await importItemsForUser(userId, toImport);
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Could not parse backup file. Check the format and try again." },
      { status: 400 }
    );
  }
}

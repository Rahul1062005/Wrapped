import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { findUserById, getAllUserItems } from "@/lib/db";

function escapeCsv(val: unknown): string {
  const s = val === null || val === undefined ? "" : String(val);
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [user, items] = await Promise.all([
    findUserById(userId),
    getAllUserItems(userId),
  ]);
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format") === "csv" ? "csv" : "json";
  const safeName = user.displayName.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "wrapped";

  if (format === "csv") {
    const headers = [
      "Year",
      "Category",
      "Section",
      "Title",
      "ReleaseYear",
      "Rating",
      "TopPick",
      "Rewatch",
      "Creator",
      "Genres",
      "PersonalNote",
      "Source",
      "PosterURL",
      "TrailerURL",
    ];
    const lines = [headers.join(",")];
    for (const item of items) {
      lines.push(
        [
          item.year,
          item.category,
          item.section,
          item.title,
          item.releaseYear,
          item.rating ?? "",
          item.isTopPick ? "yes" : "no",
          item.isRewatch ? "yes" : "no",
          item.creator ?? "",
          item.genres.join(" | "),
          item.personalNote ?? "",
          item.source,
          item.posterUrl ?? "",
          item.trailerUrl ?? "",
        ]
          .map(escapeCsv)
          .join(",")
      );
    }

    return new NextResponse(lines.join("\r\n"), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${safeName}-wrapped-backup.csv"`,
      },
    });
  }

  const backup = {
    version: 1,
    exportedAt: new Date().toISOString(),
    displayName: user.displayName,
    years: user.years,
    preferences: user.preferences,
    items: items.map(({ userId: _omit, ...rest }) => rest),
  };

  return new NextResponse(JSON.stringify(backup, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${safeName}-wrapped-backup.json"`,
    },
  });
}

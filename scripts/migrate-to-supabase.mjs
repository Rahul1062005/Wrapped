// One-shot migration script: copies .data/wrapped-db.json into Supabase.
// Usage:
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/migrate-to-supabase.mjs

import fs from "node:fs/promises";
import path from "node:path";

const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

if (!url || !serviceKey) {
  console.error(
    "Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment."
  );
  process.exit(1);
}

const dbPath = path.join(process.cwd(), ".data", "wrapped-db.json");
const raw = await fs.readFile(dbPath, "utf8");
const db = JSON.parse(raw);

async function upsert(table, rows, onConflict = "id") {
  if (!rows.length) return;
  const res = await fetch(
    `${url}/rest/v1/${table}?on_conflict=${encodeURIComponent(onConflict)}`,
    {
      method: "POST",
      headers: {
        apikey: serviceKey,
        ...(serviceKey.startsWith("sb_secret_")
          ? {}
          : { Authorization: `Bearer ${serviceKey}` }),
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates",
      },
      body: JSON.stringify(rows),
    }
  );
  if (!res.ok) {
    throw new Error(`${table} upsert failed (${res.status}): ${await res.text()}`);
  }
}

const users = (db.users ?? []).map((u) => ({
  id: u.id,
  display_name: u.displayName,
  identifier: u.identifier,
  identifier_type: u.identifierType,
  password_hash: u.passwordHash,
  years: u.years,
  active_year: u.activeYear,
  preferences: u.preferences,
  created_at: u.createdAt,
}));

const items = (db.items ?? []).map((i) => ({
  id: i.id,
  user_id: i.userId,
  year: i.year,
  category: i.category,
  section: i.section,
  external_id: i.externalId,
  source: i.source,
  title: i.title,
  release_year: i.releaseYear,
  language: i.language ?? null,
  subgenre: i.subgenre ?? null,
  creator: i.creator ?? null,
  genres: i.genres ?? [],
  synopsis: i.synopsis ?? "No synopsis available.",
  poster_url: i.posterUrl ?? null,
  backdrop_url: i.backdropUrl ?? null,
  cast_members: i.cast ?? [],
  trailer_youtube_id: i.trailerYoutubeId ?? null,
  trailer_url: i.trailerUrl ?? null,
  is_rewatch: Boolean(i.isRewatch),
  personal_note: i.personalNote ?? null,
  rating: typeof i.rating === "number" ? i.rating : null,
  is_top_pick: Boolean(i.isTopPick),
  sort_order: typeof i.sortOrder === "number" ? i.sortOrder : 0,
  added_at: i.addedAt,
}));

const shareLinks = (db.shareLinks ?? []).map((s) => ({
  id: s.id,
  user_id: s.userId,
  year: s.year,
  token: s.token,
  created_at: s.createdAt,
  updated_at: s.updatedAt,
}));

await upsert("wrapped_users", users);
await upsert("wrapped_items", items);
await upsert("wrapped_share_links", shareLinks);

console.log(
  `Migrated ${users.length} users, ${items.length} items, ${shareLinks.length} share links to Supabase.`
);

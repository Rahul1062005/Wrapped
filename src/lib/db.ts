import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { DEFAULT_PREFERENCES } from "./catalog";
import type {
  CastMember,
  CategoryId,
  MediaSource,
  PublicWrappedItem,
  SafeUser,
  SectionKey,
  ShareLink,
  UserPreferences,
  WrappedItem,
} from "./types";

interface StoredUser extends SafeUser {
  passwordHash: string;
}

interface DatabaseSchema {
  users: StoredUser[];
  items: WrappedItem[];
  shareLinks: ShareLink[];
}

/* -------------------------------------------------------------------------- */
/*                     OPTIONAL SUPABASE (POSTGREST) MODE                     */
/* -------------------------------------------------------------------------- */

function getSupabaseConfig(): { url: string; serviceKey: string } | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

interface SupabaseUserRow {
  id: string;
  display_name: string;
  identifier: string;
  identifier_type: "email" | "phone";
  password_hash: string;
  years: number[];
  active_year: number;
  preferences: UserPreferences;
  created_at: string;
}

interface SupabaseItemRow {
  id: string;
  user_id: string;
  year: number;
  category: CategoryId;
  section: SectionKey;
  external_id: string;
  source: MediaSource;
  title: string;
  release_year: string;
  language: string | null;
  subgenre: string | null;
  creator: string | null;
  genres: string[];
  synopsis: string;
  poster_url: string | null;
  backdrop_url: string | null;
  cast_members: CastMember[];
  trailer_youtube_id: string | null;
  trailer_url: string | null;
  is_rewatch: boolean;
  personal_note: string | null;
  added_at: string;
}

interface SupabaseShareRow {
  id: string;
  user_id: string;
  year: number;
  token: string;
  created_at: string;
  updated_at: string;
}

async function sbFetch<T>(
  cfg: { url: string; serviceKey: string },
  endpoint: string,
  init: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    apikey: cfg.serviceKey,
    ...(cfg.serviceKey.startsWith("sb_secret_")
      ? {}
      : { Authorization: `Bearer ${cfg.serviceKey}` }),
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string> | undefined),
  };
  const res = await fetch(`${cfg.url}/rest/v1/${endpoint}`, {
    ...init,
    headers,
    cache: "no-store",
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Supabase error ${res.status}: ${errText}`);
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

function mapUserRow(row: SupabaseUserRow): StoredUser {
  return {
    id: row.id,
    displayName: row.display_name,
    identifier: row.identifier,
    identifierType: row.identifier_type,
    passwordHash: row.password_hash,
    years: Array.isArray(row.years) ? row.years : [row.active_year],
    activeYear: row.active_year,
    preferences: row.preferences,
    createdAt: row.created_at,
  };
}

function mapItemRow(row: SupabaseItemRow): WrappedItem {
  return {
    id: row.id,
    userId: row.user_id,
    year: row.year,
    category: row.category,
    section: row.section,
    externalId: row.external_id,
    source: row.source,
    title: row.title,
    releaseYear: row.release_year,
    language: row.language ?? undefined,
    subgenre: row.subgenre ?? undefined,
    creator: row.creator ?? undefined,
    genres: Array.isArray(row.genres) ? row.genres : [],
    synopsis: row.synopsis,
    posterUrl: row.poster_url,
    backdropUrl: row.backdrop_url,
    cast: Array.isArray(row.cast_members) ? row.cast_members : [],
    trailerYoutubeId: row.trailer_youtube_id,
    trailerUrl: row.trailer_url,
    isRewatch: Boolean(row.is_rewatch),
    personalNote: row.personal_note ?? undefined,
    addedAt: row.added_at,
  };
}

function mapShareRow(row: SupabaseShareRow): ShareLink {
  return {
    id: row.id,
    userId: row.user_id,
    year: row.year,
    token: row.token,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

/* -------------------------------------------------------------------------- */
/*                          LOCAL JSON FALLBACK MODE                          */
/* -------------------------------------------------------------------------- */

const DATA_DIR = path.join(process.cwd(), ".data");
const DB_PATH = path.join(DATA_DIR, "wrapped-db.json");

let writeQueue: Promise<void> = Promise.resolve();

async function ensureDb(): Promise<DatabaseSchema> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  try {
    const raw = await fs.readFile(DB_PATH, "utf8");
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      items: Array.isArray(parsed.items) ? parsed.items : [],
      shareLinks: Array.isArray(parsed.shareLinks) ? parsed.shareLinks : [],
    };
  } catch {
    const initial: DatabaseSchema = { users: [], items: [], shareLinks: [] };
    await fs.writeFile(DB_PATH, JSON.stringify(initial, null, 2), "utf8");
    return initial;
  }
}

async function mutateDb<T>(
  mutator: (db: DatabaseSchema) => Promise<T> | T
): Promise<T> {
  let result!: T;
  const run = async () => {
    const db = await ensureDb();
    result = await mutator(db);
    await fs.writeFile(DB_PATH, JSON.stringify(db, null, 2), "utf8");
  };
  writeQueue = writeQueue.then(run, run);
  await writeQueue;
  return result;
}

export function toSafeUser(user: StoredUser): SafeUser {
  const { passwordHash: _ignored, ...safe } = user;
  return safe;
}

/* -------------------------------------------------------------------------- */
/*                                    USERS                                   */
/* -------------------------------------------------------------------------- */

export async function findUserByIdentifier(
  identifier: string
): Promise<StoredUser | null> {
  const sb = getSupabaseConfig();
  if (sb) {
    const rows = await sbFetch<SupabaseUserRow[]>(
      sb,
      `wrapped_users?identifier=eq.${encodeURIComponent(identifier)}&select=*&limit=1`
    );
    return rows?.[0] ? mapUserRow(rows[0]) : null;
  }

  const db = await ensureDb();
  return db.users.find((u) => u.identifier === identifier) ?? null;
}

export async function findUserById(userId: string): Promise<SafeUser | null> {
  const sb = getSupabaseConfig();
  if (sb) {
    const rows = await sbFetch<SupabaseUserRow[]>(
      sb,
      `wrapped_users?id=eq.${encodeURIComponent(userId)}&select=*&limit=1`
    );
    return rows?.[0] ? toSafeUser(mapUserRow(rows[0])) : null;
  }

  const db = await ensureDb();
  const user = db.users.find((u) => u.id === userId);
  return user ? toSafeUser(user) : null;
}

export async function createUser(input: {
  displayName: string;
  identifier: string;
  identifierType: "email" | "phone";
  passwordHash: string;
}): Promise<SafeUser> {
  const currentYear = new Date().getFullYear();
  const preferences: UserPreferences = {
    ...DEFAULT_PREFERENCES,
    visibleCategories: [...DEFAULT_PREFERENCES.visibleCategories],
    visibleSections: [...DEFAULT_PREFERENCES.visibleSections],
  };

  const sb = getSupabaseConfig();
  if (sb) {
    const existing = await findUserByIdentifier(input.identifier);
    if (existing) throw new Error("ACCOUNT_EXISTS");

    const id = crypto.randomUUID();
    const rows = await sbFetch<SupabaseUserRow[]>(sb, "wrapped_users", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        id,
        display_name: input.displayName.trim(),
        identifier: input.identifier,
        identifier_type: input.identifierType,
        password_hash: input.passwordHash,
        years: [currentYear],
        active_year: currentYear,
        preferences,
        created_at: new Date().toISOString(),
      }),
    });
    return toSafeUser(mapUserRow(rows[0]));
  }

  return mutateDb((db) => {
    if (db.users.some((u) => u.identifier === input.identifier)) {
      throw new Error("ACCOUNT_EXISTS");
    }

    const user: StoredUser = {
      id: crypto.randomUUID(),
      displayName: input.displayName.trim(),
      identifier: input.identifier,
      identifierType: input.identifierType,
      passwordHash: input.passwordHash,
      years: [currentYear],
      activeYear: currentYear,
      preferences,
      createdAt: new Date().toISOString(),
    };

    db.users.push(user);
    return toSafeUser(user);
  });
}

export async function updateUserPreferences(
  userId: string,
  updates: {
    displayName?: string;
    activeYear?: number;
    preferences?: Partial<UserPreferences>;
  }
): Promise<SafeUser | null> {
  const sb = getSupabaseConfig();
  if (sb) {
    const existing = await findUserById(userId);
    if (!existing) return null;

    const patch: Record<string, unknown> = {};
    if (typeof updates.displayName === "string" && updates.displayName.trim()) {
      patch.display_name = updates.displayName.trim();
    }
    if (typeof updates.activeYear === "number") {
      const years = existing.years.includes(updates.activeYear)
        ? existing.years
        : [...existing.years, updates.activeYear].sort((a, b) => b - a);
      patch.years = years;
      patch.active_year = updates.activeYear;
    }
    if (updates.preferences) {
      patch.preferences = { ...existing.preferences, ...updates.preferences };
    }

    const rows = await sbFetch<SupabaseUserRow[]>(
      sb,
      `wrapped_users?id=eq.${encodeURIComponent(userId)}`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(patch),
      }
    );
    return rows?.[0] ? toSafeUser(mapUserRow(rows[0])) : null;
  }

  return mutateDb((db) => {
    const user = db.users.find((u) => u.id === userId);
    if (!user) return null;

    if (typeof updates.displayName === "string" && updates.displayName.trim()) {
      user.displayName = updates.displayName.trim();
    }

    if (typeof updates.activeYear === "number") {
      if (!user.years.includes(updates.activeYear)) {
        user.years.push(updates.activeYear);
        user.years.sort((a, b) => b - a);
      }
      user.activeYear = updates.activeYear;
    }

    if (updates.preferences) {
      user.preferences = {
        ...user.preferences,
        ...updates.preferences,
      };
    }

    return toSafeUser(user);
  });
}

export async function addYearToUser(
  userId: string,
  year: number
): Promise<SafeUser | null> {
  return updateUserPreferences(userId, { activeYear: year });
}

/* -------------------------------------------------------------------------- */
/*                                    ITEMS                                   */
/* -------------------------------------------------------------------------- */

export async function getUserItemsForYear(
  userId: string,
  year: number
): Promise<WrappedItem[]> {
  const sb = getSupabaseConfig();
  if (sb) {
    const rows = await sbFetch<SupabaseItemRow[]>(
      sb,
      `wrapped_items?user_id=eq.${encodeURIComponent(userId)}&year=eq.${year}&select=*&order=added_at.asc`
    );
    return (rows ?? []).map(mapItemRow);
  }

  const db = await ensureDb();
  return db.items.filter((item) => item.userId === userId && item.year === year);
}

export async function addItemForUser(
  userId: string,
  input: Omit<WrappedItem, "id" | "userId" | "addedAt">
): Promise<WrappedItem> {
  const sb = getSupabaseConfig();
  if (sb) {
    const id = crypto.randomUUID();
    const rows = await sbFetch<SupabaseItemRow[]>(sb, "wrapped_items", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        id,
        user_id: userId,
        year: input.year,
        category: input.category,
        section: input.section,
        external_id: input.externalId,
        source: input.source,
        title: input.title,
        release_year: input.releaseYear,
        language: input.language ?? null,
        subgenre: input.subgenre ?? null,
        creator: input.creator ?? null,
        genres: input.genres,
        synopsis: input.synopsis,
        poster_url: input.posterUrl,
        backdrop_url: input.backdropUrl ?? null,
        cast_members: input.cast,
        trailer_youtube_id: input.trailerYoutubeId ?? null,
        trailer_url: input.trailerUrl ?? null,
        is_rewatch: Boolean(input.isRewatch),
        personal_note: input.personalNote ?? null,
        added_at: new Date().toISOString(),
      }),
    });
    return mapItemRow(rows[0]);
  }

  return mutateDb((db) => {
    const item: WrappedItem = {
      ...input,
      id: crypto.randomUUID(),
      userId,
      addedAt: new Date().toISOString(),
    };
    db.items.push(item);
    return item;
  });
}

export async function getItemByIdForUser(
  userId: string,
  itemId: string
): Promise<WrappedItem | null> {
  const sb = getSupabaseConfig();
  if (sb) {
    const rows = await sbFetch<SupabaseItemRow[]>(
      sb,
      `wrapped_items?id=eq.${encodeURIComponent(itemId)}&user_id=eq.${encodeURIComponent(userId)}&select=*&limit=1`
    );
    return rows?.[0] ? mapItemRow(rows[0]) : null;
  }

  const db = await ensureDb();
  return (
    db.items.find((item) => item.id === itemId && item.userId === userId) ??
    null
  );
}

export async function getRelatedItemsForSection(
  userId: string,
  year: number,
  category: CategoryId,
  section: SectionKey,
  excludeId: string
): Promise<WrappedItem[]> {
  const sb = getSupabaseConfig();
  if (sb) {
    const rows = await sbFetch<SupabaseItemRow[]>(
      sb,
      `wrapped_items?user_id=eq.${encodeURIComponent(userId)}&year=eq.${year}&category=eq.${encodeURIComponent(category)}&section=eq.${encodeURIComponent(section)}&id=neq.${encodeURIComponent(excludeId)}&select=*&order=added_at.asc`
    );
    return (rows ?? []).map(mapItemRow);
  }

  const db = await ensureDb();
  return db.items.filter(
    (item) =>
      item.userId === userId &&
      item.year === year &&
      item.category === category &&
      item.section === section &&
      item.id !== excludeId
  );
}

export async function updateItemForUser(
  userId: string,
  itemId: string,
  updates: Partial<
    Pick<
      WrappedItem,
      "trailerYoutubeId" | "trailerUrl" | "personalNote" | "isRewatch" | "section"
    >
  >
): Promise<WrappedItem | null> {
  const sb = getSupabaseConfig();
  if (sb) {
    const patch: Record<string, unknown> = {};
    if (updates.trailerYoutubeId !== undefined) {
      patch.trailer_youtube_id = updates.trailerYoutubeId;
    }
    if (updates.trailerUrl !== undefined) {
      patch.trailer_url = updates.trailerUrl;
    }
    if (updates.personalNote !== undefined) {
      patch.personal_note = updates.personalNote;
    }
    if (updates.isRewatch !== undefined) {
      patch.is_rewatch = updates.isRewatch;
    }
    if (updates.section !== undefined) {
      patch.section = updates.section;
    }

    const rows = await sbFetch<SupabaseItemRow[]>(
      sb,
      `wrapped_items?id=eq.${encodeURIComponent(itemId)}&user_id=eq.${encodeURIComponent(userId)}`,
      {
        method: "PATCH",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify(patch),
      }
    );
    return rows?.[0] ? mapItemRow(rows[0]) : null;
  }

  return mutateDb((db) => {
    const item = db.items.find(
      (i) => i.id === itemId && i.userId === userId
    );
    if (!item) return null;

    if (updates.trailerYoutubeId !== undefined) {
      item.trailerYoutubeId = updates.trailerYoutubeId;
    }
    if (updates.trailerUrl !== undefined) {
      item.trailerUrl = updates.trailerUrl;
    }
    if (updates.personalNote !== undefined) {
      item.personalNote = updates.personalNote;
    }
    if (updates.isRewatch !== undefined) {
      item.isRewatch = updates.isRewatch;
    }
    if (updates.section !== undefined) {
      item.section = updates.section;
    }
    return item;
  });
}

export async function deleteItemForUser(
  userId: string,
  itemId: string
): Promise<boolean> {
  const sb = getSupabaseConfig();
  if (sb) {
    const rows = await sbFetch<SupabaseItemRow[]>(
      sb,
      `wrapped_items?id=eq.${encodeURIComponent(itemId)}&user_id=eq.${encodeURIComponent(userId)}`,
      {
        method: "DELETE",
        headers: { Prefer: "return=representation" },
      }
    );
    return Array.isArray(rows) && rows.length > 0;
  }

  return mutateDb((db) => {
    const index = db.items.findIndex(
      (i) => i.id === itemId && i.userId === userId
    );
    if (index === -1) return false;
    db.items.splice(index, 1);
    return true;
  });
}

/* -------------------------------------------------------------------------- */
/*                                SHARE LINKS                                 */
/* -------------------------------------------------------------------------- */

export async function getShareLinkForUserYear(
  userId: string,
  year: number
): Promise<ShareLink | null> {
  const sb = getSupabaseConfig();
  if (sb) {
    const rows = await sbFetch<SupabaseShareRow[]>(
      sb,
      `wrapped_share_links?user_id=eq.${encodeURIComponent(userId)}&year=eq.${year}&select=*&limit=1`
    );
    return rows?.[0] ? mapShareRow(rows[0]) : null;
  }

  const db = await ensureDb();
  return (
    db.shareLinks.find((link) => link.userId === userId && link.year === year) ??
    null
  );
}

export async function createOrGetShareLink(
  userId: string,
  year: number
): Promise<ShareLink> {
  const sb = getSupabaseConfig();
  if (sb) {
    const existing = await getShareLinkForUserYear(userId, year);
    if (existing) return existing;

    const now = new Date().toISOString();
    const rows = await sbFetch<SupabaseShareRow[]>(sb, "wrapped_share_links", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        id: crypto.randomUUID(),
        user_id: userId,
        year,
        token: crypto.randomBytes(18).toString("base64url"),
        created_at: now,
        updated_at: now,
      }),
    });
    return mapShareRow(rows[0]);
  }

  return mutateDb((db) => {
    const existing = db.shareLinks.find(
      (link) => link.userId === userId && link.year === year
    );
    if (existing) return existing;

    const now = new Date().toISOString();
    let token = crypto.randomBytes(18).toString("base64url");
    while (db.shareLinks.some((link) => link.token === token)) {
      token = crypto.randomBytes(18).toString("base64url");
    }

    const shareLink: ShareLink = {
      id: crypto.randomUUID(),
      userId,
      year,
      token,
      createdAt: now,
      updatedAt: now,
    };
    db.shareLinks.push(shareLink);
    return shareLink;
  });
}

export async function revokeShareLink(
  userId: string,
  year: number
): Promise<boolean> {
  const sb = getSupabaseConfig();
  if (sb) {
    const rows = await sbFetch<SupabaseShareRow[]>(
      sb,
      `wrapped_share_links?user_id=eq.${encodeURIComponent(userId)}&year=eq.${year}`,
      {
        method: "DELETE",
        headers: { Prefer: "return=representation" },
      }
    );
    return Array.isArray(rows) && rows.length > 0;
  }

  return mutateDb((db) => {
    const index = db.shareLinks.findIndex(
      (link) => link.userId === userId && link.year === year
    );
    if (index === -1) return false;
    db.shareLinks.splice(index, 1);
    return true;
  });
}

export async function getSharedWrappedByToken(token: string): Promise<{
  year: number;
  owner: Pick<SafeUser, "displayName" | "preferences">;
  items: PublicWrappedItem[];
} | null> {
  const sb = getSupabaseConfig();
  if (sb) {
    const shareRows = await sbFetch<SupabaseShareRow[]>(
      sb,
      `wrapped_share_links?token=eq.${encodeURIComponent(token)}&select=*&limit=1`
    );
    const share = shareRows?.[0];
    if (!share) return null;

    const owner = await findUserById(share.user_id);
    if (!owner) return null;

    const rawItems = await getUserItemsForYear(share.user_id, share.year);
    const items: PublicWrappedItem[] = rawItems.map(
      ({ userId: _omit, ...publicItem }) => publicItem
    );

    return {
      year: share.year,
      owner: {
        displayName: owner.displayName,
        preferences: owner.preferences,
      },
      items,
    };
  }

  const db = await ensureDb();
  const share = db.shareLinks.find((link) => link.token === token);
  if (!share) return null;

  const owner = db.users.find((u) => u.id === share.userId);
  if (!owner) return null;

  const items: PublicWrappedItem[] = db.items
    .filter((item) => item.userId === owner.id && item.year === share.year)
    .map(({ userId: _omit, ...publicItem }) => publicItem);

  return {
    year: share.year,
    owner: {
      displayName: owner.displayName,
      preferences: owner.preferences,
    },
    items,
  };
}

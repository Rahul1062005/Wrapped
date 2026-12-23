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
  handle: string | null;
  bio: string | null;
  avatar_url: string | null;
  is_public: boolean | null;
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
  memory_tag: string | null;
  rating: number | null;
  is_top_pick: boolean;
  sort_order: number;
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

export function normalizeHandle(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^@+/, "")
    .replace(/[^a-z0-9_]+/g, "");
  return cleaned.slice(0, 24);
}

function makeDefaultHandle(displayName: string): string {
  const base = normalizeHandle(displayName) || "user";
  const padded = base.length < 3 ? `${base}user` : base;
  return padded.slice(0, 20);
}

function mapUserRow(row: SupabaseUserRow): StoredUser {
  return {
    id: row.id,
    displayName: row.display_name,
    handle: row.handle || makeDefaultHandle(row.display_name),
    bio: row.bio ?? undefined,
    avatarUrl: row.avatar_url ?? null,
    isPublic: row.is_public !== false,
    identifier: row.identifier,
    identifierType: row.identifier_type,
    passwordHash: row.password_hash,
    years: Array.isArray(row.years) ? row.years : [row.active_year],
    activeYear: row.active_year,
    preferences: {
      ...DEFAULT_PREFERENCES,
      ...row.preferences,
      customSections: row.preferences?.customSections ?? [],
      sectionOverrides: row.preferences?.sectionOverrides ?? {},
    },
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
    memoryTag: row.memory_tag ?? undefined,
    rating: row.rating !== null && row.rating !== undefined ? Number(row.rating) : null,
    isTopPick: Boolean(row.is_top_pick),
    sortOrder: Number.isFinite(row.sort_order) ? Number(row.sort_order) : 0,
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

function sortItems(items: WrappedItem[]): WrappedItem[] {
  return [...items].sort((a, b) => {
    const ao = a.sortOrder ?? 0;
    const bo = b.sortOrder ?? 0;
    if (ao !== bo) return ao - bo;
    return a.addedAt.localeCompare(b.addedAt);
  });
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
  return {
    ...safe,
    handle: safe.handle || makeDefaultHandle(safe.displayName),
    isPublic: safe.isPublic !== false,
    preferences: {
      ...DEFAULT_PREFERENCES,
      ...safe.preferences,
      customSections: safe.preferences?.customSections ?? [],
      sectionOverrides: safe.preferences?.sectionOverrides ?? {},
    },
  };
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
    customSections: [],
    sectionOverrides: {},
  };

  const sb = getSupabaseConfig();
  if (sb) {
    const existing = await findUserByIdentifier(input.identifier);
    if (existing) throw new Error("ACCOUNT_EXISTS");

    const baseHandle = makeDefaultHandle(input.displayName);
    let handle = baseHandle;
    for (let i = 2; i < 100; i++) {
      const taken = await sbFetch<Array<{ id: string }>>(
        sb,
        `wrapped_users?handle=eq.${encodeURIComponent(handle)}&select=id&limit=1`
      );
      if (!taken?.length) break;
      handle = `${baseHandle.slice(0, 16)}${i}`;
    }

    const id = crypto.randomUUID();
    const rows = await sbFetch<SupabaseUserRow[]>(sb, "wrapped_users", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        id,
        display_name: input.displayName.trim(),
        handle,
        is_public: true,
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

    const baseHandle = makeDefaultHandle(input.displayName);
    let handle = baseHandle;
    let suffix = 2;
    while (db.users.some((u) => u.handle === handle)) {
      handle = `${baseHandle.slice(0, 16)}${suffix}`;
      suffix++;
    }

    const user: StoredUser = {
      id: crypto.randomUUID(),
      displayName: input.displayName.trim(),
      handle,
      isPublic: true,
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
    handle?: string;
    bio?: string | null;
    avatarUrl?: string | null;
    isPublic?: boolean;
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
    if (typeof updates.handle === "string") {
      const nextHandle = normalizeHandle(updates.handle);
      if (nextHandle.length < 3) throw new Error("INVALID_HANDLE");
      if (nextHandle !== existing.handle) {
        const taken = await sbFetch<Array<{ id: string }>>(
          sb,
          `wrapped_users?handle=eq.${encodeURIComponent(nextHandle)}&id=neq.${encodeURIComponent(userId)}&select=id&limit=1`
        );
        if (taken?.length) throw new Error("HANDLE_TAKEN");
      }
      patch.handle = nextHandle;
    }
    if (updates.bio !== undefined) {
      patch.bio = updates.bio?.trim() || null;
    }
    if (updates.avatarUrl !== undefined) {
      patch.avatar_url = updates.avatarUrl?.trim() || null;
    }
    if (typeof updates.isPublic === "boolean") {
      patch.is_public = updates.isPublic;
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
    if (typeof updates.handle === "string") {
      const nextHandle = normalizeHandle(updates.handle);
      if (nextHandle.length < 3) throw new Error("INVALID_HANDLE");
      if (db.users.some((u) => u.id !== userId && u.handle === nextHandle)) {
        throw new Error("HANDLE_TAKEN");
      }
      user.handle = nextHandle;
    }
    if (updates.bio !== undefined) {
      user.bio = updates.bio?.trim() || undefined;
    }
    if (updates.avatarUrl !== undefined) {
      user.avatarUrl = updates.avatarUrl?.trim() || null;
    }
    if (typeof updates.isPublic === "boolean") {
      user.isPublic = updates.isPublic;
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

export async function getAllUserItems(userId: string): Promise<WrappedItem[]> {
  const sb = getSupabaseConfig();
  if (sb) {
    const rows = await sbFetch<SupabaseItemRow[]>(
      sb,
      `wrapped_items?user_id=eq.${encodeURIComponent(userId)}&select=*&order=year.desc,sort_order.asc,added_at.asc`
    );
    return (rows ?? []).map(mapItemRow);
  }

  const db = await ensureDb();
  return sortItems(db.items.filter((item) => item.userId === userId));
}

export async function getUserItemsForYear(
  userId: string,
  year: number
): Promise<WrappedItem[]> {
  const sb = getSupabaseConfig();
  if (sb) {
    const rows = await sbFetch<SupabaseItemRow[]>(
      sb,
      `wrapped_items?user_id=eq.${encodeURIComponent(userId)}&year=eq.${year}&select=*&order=sort_order.asc,added_at.asc`
    );
    return (rows ?? []).map(mapItemRow);
  }

  const db = await ensureDb();
  return sortItems(
    db.items.filter((item) => item.userId === userId && item.year === year)
  );
}

export async function addItemForUser(
  userId: string,
  input: Omit<WrappedItem, "id" | "userId" | "addedAt">
): Promise<WrappedItem> {
  const sb = getSupabaseConfig();
  if (sb) {
    const existing = await sbFetch<Array<{ sort_order: number }>>(
      sb,
      `wrapped_items?user_id=eq.${encodeURIComponent(userId)}&year=eq.${input.year}&category=eq.${encodeURIComponent(input.category)}&section=eq.${encodeURIComponent(input.section)}&select=sort_order`
    );
    const maxOrder = (existing ?? []).reduce(
      (max, r) => Math.max(max, r.sort_order ?? 0),
      -1
    );

    if (input.isTopPick) {
      await sbFetch(
        sb,
        `wrapped_items?user_id=eq.${encodeURIComponent(userId)}&year=eq.${input.year}&category=eq.${encodeURIComponent(input.category)}&is_top_pick=eq.true`,
        {
          method: "PATCH",
          body: JSON.stringify({ is_top_pick: false }),
        }
      );
    }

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
        memory_tag: input.memoryTag ?? null,
        rating:
          typeof input.rating === "number" && Number.isFinite(input.rating)
            ? input.rating
            : null,
        is_top_pick: Boolean(input.isTopPick),
        sort_order:
          typeof input.sortOrder === "number" ? input.sortOrder : maxOrder + 1,
        added_at: new Date().toISOString(),
      }),
    });
    return mapItemRow(rows[0]);
  }

  return mutateDb((db) => {
    const sectionItems = db.items.filter(
      (i) =>
        i.userId === userId &&
        i.year === input.year &&
        i.category === input.category &&
        i.section === input.section
    );
    const maxOrder = sectionItems.reduce(
      (max, i) => Math.max(max, i.sortOrder ?? 0),
      -1
    );

    if (input.isTopPick) {
      for (const existing of db.items) {
        if (
          existing.userId === userId &&
          existing.year === input.year &&
          existing.category === input.category
        ) {
          existing.isTopPick = false;
        }
      }
    }

    const item: WrappedItem = {
      ...input,
      id: crypto.randomUUID(),
      userId,
      rating:
        typeof input.rating === "number" && Number.isFinite(input.rating)
          ? input.rating
          : null,
      isTopPick: Boolean(input.isTopPick),
      sortOrder:
        typeof input.sortOrder === "number" ? input.sortOrder : maxOrder + 1,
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
      `wrapped_items?user_id=eq.${encodeURIComponent(userId)}&year=eq.${year}&category=eq.${encodeURIComponent(category)}&section=eq.${encodeURIComponent(section)}&id=neq.${encodeURIComponent(excludeId)}&select=*&order=sort_order.asc,added_at.asc`
    );
    return (rows ?? []).map(mapItemRow);
  }

  const db = await ensureDb();
  return sortItems(
    db.items.filter(
      (item) =>
        item.userId === userId &&
        item.year === year &&
        item.category === category &&
        item.section === section &&
        item.id !== excludeId
    )
  );
}

export async function updateItemForUser(
  userId: string,
  itemId: string,
  updates: Partial<
    Pick<
      WrappedItem,
      | "trailerYoutubeId"
      | "trailerUrl"
      | "personalNote"
      | "memoryTag"
      | "isRewatch"
      | "section"
      | "rating"
      | "isTopPick"
      | "sortOrder"
    >
  >
): Promise<WrappedItem | null> {
  const sb = getSupabaseConfig();
  if (sb) {
    const current = await getItemByIdForUser(userId, itemId);
    if (!current) return null;

    if (updates.isTopPick === true) {
      await sbFetch(
        sb,
        `wrapped_items?user_id=eq.${encodeURIComponent(userId)}&year=eq.${current.year}&category=eq.${encodeURIComponent(current.category)}&is_top_pick=eq.true`,
        {
          method: "PATCH",
          body: JSON.stringify({ is_top_pick: false }),
        }
      );
    }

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
    if (updates.memoryTag !== undefined) {
      patch.memory_tag = updates.memoryTag || null;
    }
    if (updates.isRewatch !== undefined) {
      patch.is_rewatch = updates.isRewatch;
    }
    if (updates.section !== undefined) {
      patch.section = updates.section;
    }
    if (updates.rating !== undefined) {
      patch.rating = updates.rating;
    }
    if (updates.isTopPick !== undefined) {
      patch.is_top_pick = updates.isTopPick;
    }
    if (updates.sortOrder !== undefined) {
      patch.sort_order = updates.sortOrder;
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

    if (updates.isTopPick === true) {
      for (const other of db.items) {
        if (
          other.userId === userId &&
          other.year === item.year &&
          other.category === item.category
        ) {
          other.isTopPick = false;
        }
      }
    }

    if (updates.trailerYoutubeId !== undefined) {
      item.trailerYoutubeId = updates.trailerYoutubeId;
    }
    if (updates.trailerUrl !== undefined) {
      item.trailerUrl = updates.trailerUrl;
    }
    if (updates.personalNote !== undefined) {
      item.personalNote = updates.personalNote;
    }
    if (updates.memoryTag !== undefined) {
      item.memoryTag = updates.memoryTag || undefined;
    }
    if (updates.isRewatch !== undefined) {
      item.isRewatch = updates.isRewatch;
    }
    if (updates.section !== undefined) {
      item.section = updates.section;
    }
    if (updates.rating !== undefined) {
      item.rating = updates.rating;
    }
    if (updates.isTopPick !== undefined) {
      item.isTopPick = updates.isTopPick;
    }
    if (updates.sortOrder !== undefined) {
      item.sortOrder = updates.sortOrder;
    }
    return item;
  });
}

export async function reorderItemsForSection(
  userId: string,
  year: number,
  category: CategoryId,
  section: SectionKey,
  orderedIds: string[]
): Promise<boolean> {
  const sb = getSupabaseConfig();
  if (sb) {
    await Promise.all(
      orderedIds.map((id, idx) =>
        sbFetch(
          sb,
          `wrapped_items?id=eq.${encodeURIComponent(id)}&user_id=eq.${encodeURIComponent(userId)}&year=eq.${year}&category=eq.${encodeURIComponent(category)}&section=eq.${encodeURIComponent(section)}`,
          {
            method: "PATCH",
            body: JSON.stringify({ sort_order: idx }),
          }
        )
      )
    );
    return true;
  }

  return mutateDb((db) => {
    const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
    for (const item of db.items) {
      if (
        item.userId === userId &&
        item.year === year &&
        item.category === category &&
        item.section === section
      ) {
        const nextOrder = orderMap.get(item.id);
        if (nextOrder !== undefined) {
          item.sortOrder = nextOrder;
        }
      }
    }
    return true;
  });
}

export async function importItemsForUser(
  userId: string,
  itemsToImport: Array<Omit<WrappedItem, "id" | "userId" | "addedAt">>
): Promise<{ importedCount: number; yearsAdded: number[] }> {
  if (itemsToImport.length === 0) {
    return { importedCount: 0, yearsAdded: [] };
  }

  const user = await findUserById(userId);
  const existingYears = new Set(user?.years ?? []);
  const newYears = new Set<number>();
  for (const item of itemsToImport) {
    if (!existingYears.has(item.year)) newYears.add(item.year);
  }

  const existingItems = await getAllUserItems(userId);
  const existingKeys = new Set(
    existingItems.map(
      (i) => `${i.year}|${i.category}|${i.section}|${i.title.trim().toLowerCase()}`
    )
  );

  const uniqueItems = itemsToImport.filter((i) => {
    const key = `${i.year}|${i.category}|${i.section}|${i.title.trim().toLowerCase()}`;
    if (existingKeys.has(key)) return false;
    existingKeys.add(key);
    return true;
  });

  if (uniqueItems.length === 0) {
    return { importedCount: 0, yearsAdded: [] };
  }

  const sb = getSupabaseConfig();
  if (sb) {
    const now = new Date().toISOString();
    const rows = uniqueItems.map((input, idx) => ({
      id: crypto.randomUUID(),
      user_id: userId,
      year: input.year,
      category: input.category,
      section: input.section,
      external_id: input.externalId || input.title.trim().toLowerCase(),
      source: input.source || "manual",
      title: input.title.trim(),
      release_year: input.releaseYear || String(input.year),
      language: input.language ?? null,
      subgenre: input.subgenre ?? null,
      creator: input.creator ?? null,
      genres: Array.isArray(input.genres) ? input.genres : [],
      synopsis: input.synopsis || "No synopsis available.",
      poster_url: input.posterUrl ?? null,
      backdrop_url: input.backdropUrl ?? null,
      cast_members: Array.isArray(input.cast) ? input.cast : [],
      trailer_youtube_id: input.trailerYoutubeId ?? null,
      trailer_url: input.trailerUrl ?? null,
      is_rewatch: Boolean(input.isRewatch),
      personal_note: input.personalNote ?? null,
      rating:
        typeof input.rating === "number" && Number.isFinite(input.rating)
          ? input.rating
          : null,
      is_top_pick: false,
      sort_order: typeof input.sortOrder === "number" ? input.sortOrder : idx,
      added_at: now,
    }));

    // Insert in chunks of 50 to avoid large request bodies
    for (let i = 0; i < rows.length; i += 50) {
      await sbFetch(sb, "wrapped_items", {
        method: "POST",
        body: JSON.stringify(rows.slice(i, i + 50)),
      });
    }
  } else {
    await mutateDb((db) => {
      const now = new Date().toISOString();
      uniqueItems.forEach((input, idx) => {
        db.items.push({
          ...input,
          id: crypto.randomUUID(),
          userId,
          title: input.title.trim(),
          externalId: input.externalId || input.title.trim().toLowerCase(),
          source: input.source || "manual",
          releaseYear: input.releaseYear || String(input.year),
          genres: Array.isArray(input.genres) ? input.genres : [],
          synopsis: input.synopsis || "No synopsis available.",
          posterUrl: input.posterUrl ?? null,
          cast: Array.isArray(input.cast) ? input.cast : [],
          isRewatch: Boolean(input.isRewatch),
          rating:
            typeof input.rating === "number" && Number.isFinite(input.rating)
              ? input.rating
              : null,
          isTopPick: false,
          sortOrder: typeof input.sortOrder === "number" ? input.sortOrder : idx,
          addedAt: now,
        });
      });
    });
  }

  for (const yr of newYears) {
    await addYearToUser(userId, yr);
  }

  return {
    importedCount: uniqueItems.length,
    yearsAdded: Array.from(newYears).sort((a, b) => b - a),
  };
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

  const items: PublicWrappedItem[] = sortItems(
    db.items.filter((item) => item.userId === owner.id && item.year === share.year)
  ).map(({ userId: _omit, ...publicItem }) => publicItem);

  return {
    year: share.year,
    owner: {
      displayName: owner.displayName,
      preferences: owner.preferences,
    },
    items,
  };
}

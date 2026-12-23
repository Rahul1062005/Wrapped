import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { DEFAULT_PREFERENCES } from "./catalog";
import type {
  CategoryId,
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

export async function findUserByIdentifier(
  identifier: string
): Promise<StoredUser | null> {
  const db = await ensureDb();
  return db.users.find((u) => u.identifier === identifier) ?? null;
}

export async function findUserById(userId: string): Promise<SafeUser | null> {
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
      preferences: {
        ...DEFAULT_PREFERENCES,
        visibleCategories: [...DEFAULT_PREFERENCES.visibleCategories],
        visibleSections: [...DEFAULT_PREFERENCES.visibleSections],
      },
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
  return mutateDb((db) => {
    const user = db.users.find((u) => u.id === userId);
    if (!user) return null;

    if (!user.years.includes(year)) {
      user.years.push(year);
      user.years.sort((a, b) => b - a);
    }
    user.activeYear = year;
    return toSafeUser(user);
  });
}

export async function getUserItemsForYear(
  userId: string,
  year: number
): Promise<WrappedItem[]> {
  const db = await ensureDb();
  return db.items.filter((item) => item.userId === userId && item.year === year);
}

export async function addItemForUser(
  userId: string,
  input: Omit<WrappedItem, "id" | "userId" | "addedAt">
): Promise<WrappedItem> {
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
  return mutateDb((db) => {
    const index = db.items.findIndex(
      (i) => i.id === itemId && i.userId === userId
    );
    if (index === -1) return false;
    db.items.splice(index, 1);
    return true;
  });
}

export async function getShareLinkForUserYear(
  userId: string,
  year: number
): Promise<ShareLink | null> {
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

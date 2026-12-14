import crypto from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { DEFAULT_PREFERENCES } from "./catalog";
import type { SafeUser, UserPreferences, WrappedItem } from "./types";

interface StoredUser extends SafeUser {
  passwordHash: string;
}

interface DatabaseSchema {
  users: StoredUser[];
  items: WrappedItem[];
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
    };
  } catch {
    const initial: DatabaseSchema = { users: [], items: [] };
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

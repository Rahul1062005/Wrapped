import crypto from "node:crypto";
import type {
  AppearanceMode,
  CategoryId,
  ConversationSummary,
  DirectMessage,
  FriendActivityItem,
  PersonalAward,
  PublicProfileSummary,
  PublicWrappedItem,
  TasteMatchResult,
  ThemePalette,
  UserPreferences,
} from "./types";

function getSupabaseConfig(): { url: string; serviceKey: string } | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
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

interface SbUserRow {
  id: string;
  display_name: string;
  handle: string;
  bio: string | null;
  avatar_url?: string | null;
  is_public: boolean | null;
  years: number[];
  active_year: number;
  preferences: UserPreferences;
}

interface SbItemRow {
  id: string;
  user_id: string;
  year: number;
  category: CategoryId;
  section: string;
  external_id: string;
  source: string;
  title: string;
  release_year: string;
  language: string | null;
  subgenre: string | null;
  creator: string | null;
  genres: string[];
  synopsis: string;
  poster_url: string | null;
  backdrop_url: string | null;
  cast_members: Array<{ name: string; role: string; imageUrl?: string | null }>;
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

interface SbFollowRow {
  follower_id: string;
  following_id: string;
  created_at: string;
}

interface SbMessageRow {
  id: string;
  sender_id: string;
  recipient_id: string;
  body: string;
  read_at: string | null;
  created_at: string;
}

function mapMsg(r: SbMessageRow): DirectMessage {
  return {
    id: r.id,
    senderId: r.sender_id,
    recipientId: r.recipient_id,
    body: r.body,
    readAt: r.read_at,
    createdAt: r.created_at,
  };
}

function toSummary(
  u: SbUserRow,
  followersCount: number,
  followingCount: number,
  isFollowing: boolean,
  isSelf: boolean,
  totalItems?: number
): PublicProfileSummary {
  const palette: ThemePalette = u.preferences?.palette ?? "warm-umber";
  const appearance: AppearanceMode = u.preferences?.appearance ?? "dark";
  return {
    id: u.id,
    displayName: u.display_name,
    handle: u.handle,
    bio: u.bio ?? undefined,
    avatarUrl: u.avatar_url ?? null,
    isPublic: u.is_public !== false,
    palette,
    appearance,
    followersCount,
    followingCount,
    isFollowing,
    isSelf,
    totalItems,
  };
}

export async function getPublicProfilePageData(
  rawHandle: string,
  viewerUserId: string | null
): Promise<{
  profile: PublicProfileSummary;
  years: number[];
  preferences: UserPreferences;
  items: PublicWrappedItem[];
  privateBlocked: boolean;
} | null> {
  const sb = getSupabaseConfig();
  if (!sb) return null;

  const handle = rawHandle.trim().toLowerCase().replace(/^@+/, "");
  if (!handle) return null;

  const rows = await sbFetch<SbUserRow[]>(
    sb,
    `wrapped_users?handle=eq.${encodeURIComponent(handle)}&select=id,display_name,handle,bio,avatar_url,is_public,years,active_year,preferences&limit=1`
  );
  const owner = rows?.[0];
  if (!owner) return null;

  const [followers, following] = await Promise.all([
    sbFetch<SbFollowRow[]>(
      sb,
      `wrapped_follows?following_id=eq.${encodeURIComponent(owner.id)}&select=follower_id`
    ),
    sbFetch<SbFollowRow[]>(
      sb,
      `wrapped_follows?follower_id=eq.${encodeURIComponent(owner.id)}&select=following_id`
    ),
  ]);

  const isSelf = viewerUserId === owner.id;
  const isFollowing = Boolean(
    viewerUserId && followers.some((f) => f.follower_id === viewerUserId)
  );
  const isPublic = owner.is_public !== false;

  if (!isPublic && !isSelf) {
    return {
      profile: toSummary(owner, followers.length, following.length, isFollowing, false, 0),
      years: [],
      preferences: owner.preferences,
      items: [],
      privateBlocked: true,
    };
  }

  const itemRows = await sbFetch<SbItemRow[]>(
    sb,
    `wrapped_items?user_id=eq.${encodeURIComponent(owner.id)}&select=*&order=year.desc,sort_order.asc,added_at.asc`
  );

  const items: PublicWrappedItem[] = (itemRows ?? []).map((r) => ({
    id: r.id,
    year: r.year,
    category: r.category,
    section: r.section,
    externalId: r.external_id,
    source: r.source as PublicWrappedItem["source"],
    title: r.title,
    releaseYear: r.release_year,
    language: r.language ?? undefined,
    subgenre: r.subgenre ?? undefined,
    creator: r.creator ?? undefined,
    genres: Array.isArray(r.genres) ? r.genres : [],
    synopsis: r.synopsis,
    posterUrl: r.poster_url,
    backdropUrl: r.backdrop_url,
    cast: Array.isArray(r.cast_members) ? r.cast_members : [],
    trailerYoutubeId: r.trailer_youtube_id,
    trailerUrl: r.trailer_url,
    isRewatch: Boolean(r.is_rewatch),
    personalNote: r.personal_note ?? undefined,
    memoryTag: r.memory_tag ?? undefined,
    rating: r.rating !== null && r.rating !== undefined ? Number(r.rating) : null,
    isTopPick: Boolean(r.is_top_pick),
    sortOrder: Number.isFinite(r.sort_order) ? Number(r.sort_order) : 0,
    addedAt: r.added_at,
  }));

  const yearSet = new Set<number>(owner.years ?? []);
  for (const item of items) yearSet.add(item.year);
  const years = Array.from(yearSet).sort((a, b) => b - a);

  return {
    profile: toSummary(
      owner,
      followers.length,
      following.length,
      isFollowing,
      isSelf,
      items.length
    ),
    years,
    preferences: owner.preferences,
    items,
    privateBlocked: false,
  };
}

export async function searchProfiles(
  query: string,
  viewerUserId: string
): Promise<PublicProfileSummary[]> {
  const sb = getSupabaseConfig();
  if (!sb) return [];

  const q = query.trim().toLowerCase().replace(/^@+/, "");
  const allFollows = await sbFetch<SbFollowRow[]>(
    sb,
    `wrapped_follows?follower_id=eq.${encodeURIComponent(viewerUserId)}&select=following_id`
  );
  const followingIds = new Set(allFollows.map((f) => f.following_id));

  let users: SbUserRow[] = [];
  if (q) {
    users = await sbFetch<SbUserRow[]>(
      sb,
      `wrapped_users?or=(handle.ilike.*${encodeURIComponent(q)}*,display_name.ilike.*${encodeURIComponent(q)}*)&select=id,display_name,handle,bio,avatar_url,is_public,years,active_year,preferences&limit=20`
    );
  } else {
    users = await sbFetch<SbUserRow[]>(
      sb,
      `wrapped_users?is_public=eq.true&select=id,display_name,handle,bio,avatar_url,is_public,years,active_year,preferences&limit=20`
    );
  }

  return (users ?? [])
    .filter((u) => u.id !== viewerUserId && (u.is_public !== false || followingIds.has(u.id)))
    .map((u) =>
      toSummary(u, 0, 0, followingIds.has(u.id), false)
    );
}

export async function toggleFollowByHandle(
  followerId: string,
  rawHandle: string
): Promise<{ following: boolean; followersCount: number } | null> {
  const sb = getSupabaseConfig();
  if (!sb) return null;

  const handle = rawHandle.trim().toLowerCase().replace(/^@+/, "");
  const targets = await sbFetch<Array<{ id: string }>>(
    sb,
    `wrapped_users?handle=eq.${encodeURIComponent(handle)}&select=id&limit=1`
  );
  const targetId = targets?.[0]?.id;
  if (!targetId || targetId === followerId) return null;

  const existing = await sbFetch<SbFollowRow[]>(
    sb,
    `wrapped_follows?follower_id=eq.${encodeURIComponent(followerId)}&following_id=eq.${encodeURIComponent(targetId)}&select=follower_id&limit=1`
  );

  let following = false;
  if (existing?.length) {
    await sbFetch(
      sb,
      `wrapped_follows?follower_id=eq.${encodeURIComponent(followerId)}&following_id=eq.${encodeURIComponent(targetId)}`,
      { method: "DELETE" }
    );
    following = false;
  } else {
    await sbFetch(sb, "wrapped_follows", {
      method: "POST",
      body: JSON.stringify({
        follower_id: followerId,
        following_id: targetId,
      }),
    });
    following = true;
  }

  const allFollowers = await sbFetch<Array<{ follower_id: string }>>(
    sb,
    `wrapped_follows?following_id=eq.${encodeURIComponent(targetId)}&select=follower_id`
  );
  return { following, followersCount: allFollowers.length };
}

export async function getConnectionsForUser(
  userId: string
): Promise<{
  following: PublicProfileSummary[];
  followers: PublicProfileSummary[];
}> {
  const sb = getSupabaseConfig();
  if (!sb) return { following: [], followers: [] };

  const [followingRows, followerRows] = await Promise.all([
    sbFetch<SbFollowRow[]>(
      sb,
      `wrapped_follows?follower_id=eq.${encodeURIComponent(userId)}&select=following_id`
    ),
    sbFetch<SbFollowRow[]>(
      sb,
      `wrapped_follows?following_id=eq.${encodeURIComponent(userId)}&select=follower_id`
    ),
  ]);

  const followingIds = new Set(followingRows.map((r) => r.following_id));
  const followerIds = new Set(followerRows.map((r) => r.follower_id));
  const allIds = Array.from(new Set([...followingIds, ...followerIds]));
  if (allIds.length === 0) return { following: [], followers: [] };

  const inClause = allIds.map((id) => `"${id}"`).join(",");
  const users = await sbFetch<SbUserRow[]>(
    sb,
    `wrapped_users?id=in.(${encodeURIComponent(inClause)})&select=id,display_name,handle,bio,avatar_url,is_public,years,active_year,preferences`
  );

  const byId = new Map((users ?? []).map((u) => [u.id, u]));
  return {
    following: Array.from(followingIds)
      .map((id) => byId.get(id))
      .filter((u): u is SbUserRow => Boolean(u))
      .map((u) => toSummary(u, 0, 0, true, false)),
    followers: Array.from(followerIds)
      .map((id) => byId.get(id))
      .filter((u): u is SbUserRow => Boolean(u))
      .map((u) => toSummary(u, 0, 0, followingIds.has(u.id), false)),
  };
}

export async function getFriendActivity(
  userId: string
): Promise<FriendActivityItem[]> {
  const sb = getSupabaseConfig();
  if (!sb) return [];

  const followingRows = await sbFetch<SbFollowRow[]>(
    sb,
    `wrapped_follows?follower_id=eq.${encodeURIComponent(userId)}&select=following_id`
  );
  const ids = followingRows.map((r) => r.following_id);
  if (ids.length === 0) return [];

  const inClause = ids.map((id) => `"${id}"`).join(",");
  const [users, items] = await Promise.all([
    sbFetch<SbUserRow[]>(
      sb,
      `wrapped_users?id=in.(${encodeURIComponent(inClause)})&is_public=eq.true&select=id,display_name,handle,bio,avatar_url,is_public,years,active_year,preferences`
    ),
    sbFetch<SbItemRow[]>(
      sb,
      `wrapped_items?user_id=in.(${encodeURIComponent(inClause)})&select=id,user_id,year,category,title,release_year,poster_url,rating,is_top_pick,memory_tag,added_at&order=added_at.desc&limit=30`
    ),
  ]);

  const userMap = new Map((users ?? []).map((u) => [u.id, u]));
  return (items ?? [])
    .filter((item) => userMap.has(item.user_id))
    .map((item) => {
      const owner = userMap.get(item.user_id)!;
      return {
        id: item.id,
        userHandle: owner.handle,
        userDisplayName: owner.display_name,
        year: item.year,
        category: item.category,
        title: item.title,
        releaseYear: item.release_year,
        posterUrl: item.poster_url,
        rating: item.rating !== null && item.rating !== undefined ? Number(item.rating) : null,
        isTopPick: Boolean(item.is_top_pick),
        memoryTag: item.memory_tag ?? undefined,
        addedAt: item.added_at,
      };
    });
}

export async function getUnreadMessageCount(userId: string): Promise<number> {
  const sb = getSupabaseConfig();
  if (!sb) return 0;

  const rows = await sbFetch<Array<{ id: string }>>(
    sb,
    `wrapped_messages?recipient_id=eq.${encodeURIComponent(userId)}&read_at=is.null&select=id`
  );
  return rows?.length ?? 0;
}

export async function getConversations(
  userId: string
): Promise<ConversationSummary[]> {
  const sb = getSupabaseConfig();
  if (!sb) return [];

  const rows = await sbFetch<SbMessageRow[]>(
    sb,
    `wrapped_messages?or=(sender_id.eq.${encodeURIComponent(userId)},recipient_id.eq.${encodeURIComponent(userId)})&select=*&order=created_at.desc&limit=200`
  );
  if (!rows?.length) return [];

  const peerLast = new Map<string, SbMessageRow>();
  const peerUnread = new Map<string, number>();

  for (const m of rows) {
    const peerId = m.sender_id === userId ? m.recipient_id : m.sender_id;
    if (!peerLast.has(peerId)) peerLast.set(peerId, m);
    if (m.recipient_id === userId && !m.read_at) {
      peerUnread.set(peerId, (peerUnread.get(peerId) ?? 0) + 1);
    }
  }

  const peerIds = Array.from(peerLast.keys());
  const inClause = peerIds.map((id) => `"${id}"`).join(",");
  const users = await sbFetch<SbUserRow[]>(
    sb,
    `wrapped_users?id=in.(${encodeURIComponent(inClause)})&select=id,display_name,handle,bio,avatar_url,is_public,years,active_year,preferences`
  );
  const userMap = new Map((users ?? []).map((u) => [u.id, u]));

  return peerIds
    .map((peerId) => {
      const u = userMap.get(peerId);
      const last = peerLast.get(peerId);
      if (!u || !last) return null;
      return {
        user: toSummary(u, 0, 0, false, false),
        lastMessage: mapMsg(last),
        unreadCount: peerUnread.get(peerId) ?? 0,
      };
    })
    .filter((c): c is ConversationSummary => c !== null);
}

export async function getConversationMessages(
  userId: string,
  peerHandle: string
): Promise<{ peer: PublicProfileSummary; messages: DirectMessage[] } | null> {
  const sb = getSupabaseConfig();
  if (!sb) return null;

  const handle = peerHandle.trim().toLowerCase().replace(/^@+/, "");
  const peerRows = await sbFetch<SbUserRow[]>(
    sb,
    `wrapped_users?handle=eq.${encodeURIComponent(handle)}&select=id,display_name,handle,bio,avatar_url,is_public,years,active_year,preferences&limit=1`
  );
  const peer = peerRows?.[0];
  if (!peer || peer.id === userId) return null;

  const rows = await sbFetch<SbMessageRow[]>(
    sb,
    `wrapped_messages?or=(and(sender_id.eq.${encodeURIComponent(userId)},recipient_id.eq.${encodeURIComponent(peer.id)}),and(sender_id.eq.${encodeURIComponent(peer.id)},recipient_id.eq.${encodeURIComponent(userId)}))&select=*&order=created_at.asc&limit=100`
  );

  // Mark incoming unread messages as read
  const hasUnread = (rows ?? []).some(
    (m) => m.recipient_id === userId && !m.read_at
  );
  if (hasUnread) {
    await sbFetch(
      sb,
      `wrapped_messages?sender_id=eq.${encodeURIComponent(peer.id)}&recipient_id=eq.${encodeURIComponent(userId)}&read_at=is.null`,
      {
        method: "PATCH",
        body: JSON.stringify({ read_at: new Date().toISOString() }),
      }
    );
  }

  return {
    peer: toSummary(peer, 0, 0, false, false),
    messages: (rows ?? []).map(mapMsg),
  };
}

export async function sendMessageToHandle(
  senderId: string,
  recipientHandle: string,
  rawBody: string
): Promise<DirectMessage> {
  const sb = getSupabaseConfig();
  if (!sb) throw new Error("CLOUD_REQUIRED");

  const body = rawBody.trim();
  if (!body || body.length > 2000) throw new Error("INVALID_MESSAGE");

  const handle = recipientHandle.trim().toLowerCase().replace(/^@+/, "");
  const peerRows = await sbFetch<SbUserRow[]>(
    sb,
    `wrapped_users?handle=eq.${encodeURIComponent(handle)}&select=id,is_public&limit=1`
  );
  const peer = peerRows?.[0];
  if (!peer || peer.id === senderId) throw new Error("RECIPIENT_NOT_FOUND");

  if (peer.is_public === false) {
    const follows = await sbFetch<SbFollowRow[]>(
      sb,
      `wrapped_follows?or=(and(follower_id.eq.${encodeURIComponent(senderId)},following_id.eq.${encodeURIComponent(peer.id)}),and(follower_id.eq.${encodeURIComponent(peer.id)},following_id.eq.${encodeURIComponent(senderId)}))&select=follower_id&limit=1`
    );
    if (!follows?.length) throw new Error("PRIVATE_PROFILE");
  }

  const rows = await sbFetch<SbMessageRow[]>(sb, "wrapped_messages", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      id: crypto.randomUUID(),
      sender_id: senderId,
      recipient_id: peer.id,
      body,
      created_at: new Date().toISOString(),
    }),
  });
  return mapMsg(rows[0]);
}

export async function deleteOwnMessage(
  userId: string,
  messageId: string
): Promise<boolean> {
  const sb = getSupabaseConfig();
  if (!sb) return false;

  const rows = await sbFetch<SbMessageRow[]>(
    sb,
    `wrapped_messages?id=eq.${encodeURIComponent(messageId)}&sender_id=eq.${encodeURIComponent(userId)}`,
    {
      method: "DELETE",
      headers: { Prefer: "return=representation" },
    }
  );
  return Array.isArray(rows) && rows.length > 0;
}

/* -------------------------------------------------------------------------- */
/*                              PERSONAL AWARDS                               */
/* -------------------------------------------------------------------------- */

interface SbAwardRow {
  id: string;
  user_id: string;
  year: number;
  award_name: string;
  item_id: string | null;
  note: string | null;
  created_at: string;
}

function mapAwardRow(r: SbAwardRow): PersonalAward {
  return {
    id: r.id,
    year: r.year,
    awardName: r.award_name,
    itemId: r.item_id,
    note: r.note ?? undefined,
    createdAt: r.created_at,
  };
}

export async function getAwardsForUser(
  userId: string,
  year?: number
): Promise<PersonalAward[]> {
  const sb = getSupabaseConfig();
  if (!sb) return [];

  const filter = year
    ? `user_id=eq.${encodeURIComponent(userId)}&year=eq.${year}`
    : `user_id=eq.${encodeURIComponent(userId)}`;

  const rows = await sbFetch<SbAwardRow[]>(
    sb,
    `wrapped_awards?${filter}&select=*&order=created_at.asc`
  );
  return (rows ?? []).map(mapAwardRow);
}

export async function createAwardForUser(
  userId: string,
  input: { year: number; awardName: string; itemId?: string | null; note?: string }
): Promise<PersonalAward> {
  const sb = getSupabaseConfig();
  if (!sb) throw new Error("CLOUD_REQUIRED");

  const rows = await sbFetch<SbAwardRow[]>(sb, "wrapped_awards", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      id: crypto.randomUUID(),
      user_id: userId,
      year: input.year,
      award_name: input.awardName.trim().slice(0, 80),
      item_id: input.itemId ?? null,
      note: input.note?.trim().slice(0, 240) || null,
      created_at: new Date().toISOString(),
    }),
  });
  return mapAwardRow(rows[0]);
}

export async function deleteAwardForUser(
  userId: string,
  awardId: string
): Promise<boolean> {
  const sb = getSupabaseConfig();
  if (!sb) return false;

  const rows = await sbFetch<SbAwardRow[]>(
    sb,
    `wrapped_awards?id=eq.${encodeURIComponent(awardId)}&user_id=eq.${encodeURIComponent(userId)}`,
    {
      method: "DELETE",
      headers: { Prefer: "return=representation" },
    }
  );
  return Array.isArray(rows) && rows.length > 0;
}

/* -------------------------------------------------------------------------- */
/*                                TASTE MATCH                                 */
/* -------------------------------------------------------------------------- */

function normKey(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "").trim();
}

export function computeTasteMatch(
  viewerItems: Array<{
    title: string;
    genres: string[];
    creator?: string;
    rating?: number | null;
  }>,
  ownerItems: Array<{
    title: string;
    genres: string[];
    creator?: string;
    rating?: number | null;
  }>
): TasteMatchResult {
  if (viewerItems.length === 0 || ownerItems.length === 0) {
    return {
      score: null,
      sharedTitles: [],
      sharedGenres: [],
      sharedCreators: [],
    };
  }

  const viewerTitleMap = new Map<string, { title: string; rating?: number | null }>();
  for (const i of viewerItems) {
    const k = normKey(i.title);
    if (k) viewerTitleMap.set(k, { title: i.title, rating: i.rating });
  }
  const ownerTitleMap = new Map<string, { title: string; rating?: number | null }>();
  for (const i of ownerItems) {
    const k = normKey(i.title);
    if (k) ownerTitleMap.set(k, { title: i.title, rating: i.rating });
  }

  const sharedTitles: string[] = [];
  let ratingAgreement = 0;
  let ratingPairs = 0;
  for (const [k, v] of viewerTitleMap.entries()) {
    const o = ownerTitleMap.get(k);
    if (o) {
      sharedTitles.push(o.title);
      if (typeof v.rating === "number" && typeof o.rating === "number") {
        ratingPairs += 1;
        ratingAgreement += Math.max(0, 1 - Math.abs(v.rating - o.rating) / 10);
      }
    }
  }

  const viewerGenres = new Set(viewerItems.flatMap((i) => i.genres.map((g) => g.trim()).filter(Boolean)));
  const ownerGenres = new Set(ownerItems.flatMap((i) => i.genres.map((g) => g.trim()).filter(Boolean)));
  const sharedGenres = Array.from(ownerGenres).filter((g) =>
    Array.from(viewerGenres).some((vg) => vg.toLowerCase() === g.toLowerCase())
  );

  const viewerCreators = new Set(
    viewerItems.map((i) => i.creator?.trim()).filter((c): c is string => Boolean(c))
  );
  const ownerCreators = new Set(
    ownerItems.map((i) => i.creator?.trim()).filter((c): c is string => Boolean(c))
  );
  const sharedCreators = Array.from(ownerCreators).filter((c) =>
    Array.from(viewerCreators).some((vc) => vc.toLowerCase() === c.toLowerCase())
  );

  const minTitles = Math.max(1, Math.min(viewerTitleMap.size, ownerTitleMap.size));
  const titleRatio = Math.min(1, sharedTitles.length / minTitles);

  const genreUnion = new Set([
    ...Array.from(viewerGenres).map((g) => g.toLowerCase()),
    ...Array.from(ownerGenres).map((g) => g.toLowerCase()),
  ]).size;
  const genreRatio = genreUnion > 0 ? sharedGenres.length / genreUnion : 0;

  const creatorUnion = new Set([
    ...Array.from(viewerCreators).map((c) => c.toLowerCase()),
    ...Array.from(ownerCreators).map((c) => c.toLowerCase()),
  ]).size;
  const creatorRatio = creatorUnion > 0 ? Math.min(1, (sharedCreators.length / creatorUnion) * 2.5) : 0;

  const ratingBonus = ratingPairs > 0 ? ratingAgreement / ratingPairs : 0.5;

  // Weighted score capped cleanly between 0 and 100
  let weighted =
    titleRatio * 0.5 + genreRatio * 0.25 + creatorRatio * 0.1 + ratingBonus * 0.15;
  if (sharedTitles.length === 0 && sharedGenres.length === 0 && sharedCreators.length === 0) {
    weighted = 0;
  }

  return {
    score: Math.min(99, Math.max(0, Math.round(weighted * 100))),
    sharedTitles: sharedTitles.slice(0, 6),
    sharedGenres: sharedGenres.slice(0, 6),
    sharedCreators: sharedCreators.slice(0, 4),
  };
}

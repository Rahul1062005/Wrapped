"use client";

import {
  ArrowLeft,
  BarChart3,
  Camera,
  Check,
  Copy,
  Crown,
  Download,
  ExternalLink,
  Globe,
  Lock,
  MessageCircle,
  Search,
  Send,
  Settings,
  Share2,
  Star,
  Trash2,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES } from "@/lib/catalog";
import type {
  ConversationSummary,
  DirectMessage,
  FriendActivityItem,
  PersonalAward,
  PublicProfileSummary,
  SafeUser,
  WrappedItem,
} from "@/lib/types";
import { PushNotificationsCard } from "./PushNotificationsCard";
import { SettingsDrawer } from "./SettingsDrawer";
import { ShareModal } from "./ShareModal";
import { StatsModal } from "./StatsModal";

interface ProfileHubClientProps {
  initialUser: SafeUser;
  items: WrappedItem[];
  initialAwards: PersonalAward[];
  initialFollowing: PublicProfileSummary[];
  initialFollowers: PublicProfileSummary[];
  initialIncomingRequests: PublicProfileSummary[];
  initialOutgoingRequests: PublicProfileSummary[];
  initialActivity: FriendActivityItem[];
  initialConversations: ConversationSummary[];
  initialUnreadCount: number;
  initialTab: "overview" | "awards" | "friends" | "messages" | "edit";
  initialDmHandle: string | null;
}

const AWARD_PRESETS = [
  "Best Soundtrack",
  "Best Plot Twist",
  "Best Boss Fight",
  "Biggest Cry",
  "Best Cinematography",
  "Best Ending",
  "Hidden Gem",
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function ProfileHubClient({
  initialUser,
  items,
  initialAwards,
  initialFollowing,
  initialFollowers,
  initialIncomingRequests,
  initialOutgoingRequests,
  initialActivity,
  initialConversations,
  initialUnreadCount,
  initialTab,
  initialDmHandle,
}: ProfileHubClientProps) {
  const router = useRouter();
  const [user, setUser] = useState<SafeUser>(initialUser);
  const [tab, setTab] = useState<
    "overview" | "awards" | "friends" | "messages" | "edit"
  >(initialTab);
  const [awards, setAwards] = useState<PersonalAward[]>(initialAwards);
  const [awardYear, setAwardYear] = useState<number>(initialUser.activeYear);
  const [awardName, setAwardName] = useState("");
  const [awardItemId, setAwardItemId] = useState("");
  const [awardNote, setAwardNote] = useState("");
  const [savingAward, setSavingAward] = useState(false);

  // Social state
  const [following, setFollowing] =
    useState<PublicProfileSummary[]>(initialFollowing);
  const [followers, setFollowers] =
    useState<PublicProfileSummary[]>(initialFollowers);
  const [incomingRequests, setIncomingRequests] = useState<PublicProfileSummary[]>(
    initialIncomingRequests
  );
  const [outgoingRequests, setOutgoingRequests] = useState<PublicProfileSummary[]>(
    initialOutgoingRequests
  );
  const [activity, setActivity] =
    useState<FriendActivityItem[]>(initialActivity);
  const [conversations, setConversations] =
    useState<ConversationSummary[]>(initialConversations);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);

  // Friends search
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<PublicProfileSummary[]>([]);
  const [searching, setSearching] = useState(false);

  // Direct messages
  const [activePeer, setActivePeer] = useState<PublicProfileSummary | null>(
    null
  );
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  // Edit profile form
  const [nameInput, setNameInput] = useState(initialUser.displayName);
  const [handleInput, setHandleInput] = useState(initialUser.handle);
  const [bioInput, setBioInput] = useState(initialUser.bio ?? "");
  const [isPublic, setIsPublic] = useState(initialUser.isPublic);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [profileErr, setProfileErr] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [statsYear, setStatsYear] = useState<number | null>(null);
  const [shareYear, setShareYear] = useState<number | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  async function handleAvatarSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setAvatarError("Please choose an image file.");
      return;
    }

    setSavingAvatar(true);
    setAvatarError(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const img = new Image();
        const objectUrl = URL.createObjectURL(file);
        img.onload = () => {
          URL.revokeObjectURL(objectUrl);
          const size = 256;
          const canvas = document.createElement("canvas");
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext("2d");
          if (!ctx) return reject(new Error("Canvas unavailable"));
          // Center-crop to square
          const minSide = Math.min(img.width, img.height);
          const sx = (img.width - minSide) / 2;
          const sy = (img.height - minSide) / 2;
          ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        };
        img.onerror = () => {
          URL.revokeObjectURL(objectUrl);
          reject(new Error("Invalid image"));
        };
        img.src = objectUrl;
      });

      const res = await fetch("/api/user/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl: dataUrl }),
      });
      const data = (await res.json()) as { user?: SafeUser; error?: string };
      if (!res.ok || !data.user) {
        setAvatarError(data.error || "Could not save profile picture.");
        return;
      }
      setUser(data.user);
      router.refresh();
    } catch {
      setAvatarError("Could not process image. Try another photo.");
    } finally {
      setSavingAvatar(false);
    }
  }

  async function handleRemoveAvatar() {
    setSavingAvatar(true);
    setAvatarError(null);
    try {
      const res = await fetch("/api/user/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarUrl: null }),
      });
      const data = (await res.json()) as { user?: SafeUser };
      if (res.ok && data.user) {
        setUser(data.user);
        router.refresh();
      }
    } finally {
      setSavingAvatar(false);
    }
  }

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-palette", user.preferences.palette);
    root.setAttribute("data-mode", user.preferences.appearance);
  }, [user.preferences.palette, user.preferences.appearance]);

  const refreshSocial = useCallback(async () => {
    const [fRes, mRes] = await Promise.all([
      fetch("/api/friends"),
      fetch("/api/messages"),
    ]);
    if (fRes.ok) {
      const f = (await fRes.json()) as {
        following?: PublicProfileSummary[];
        followers?: PublicProfileSummary[];
        incomingRequests?: PublicProfileSummary[];
        outgoingRequests?: PublicProfileSummary[];
        activity?: FriendActivityItem[];
        unreadCount?: number;
      };
      setFollowing(f.following ?? []);
      setFollowers(f.followers ?? []);
      setIncomingRequests(f.incomingRequests ?? []);
      setOutgoingRequests(f.outgoingRequests ?? []);
      setActivity(f.activity ?? []);
      if (typeof f.unreadCount === "number") setUnreadCount(f.unreadCount);
    }
    if (mRes.ok) {
      const m = (await mRes.json()) as {
        conversations?: ConversationSummary[];
        unreadCount?: number;
      };
      setConversations(m.conversations ?? []);
      if (typeof m.unreadCount === "number") setUnreadCount(m.unreadCount);
    }
  }, []);

  const openThread = useCallback(
    async (handle: string) => {
      setTab("messages");
      setChatError(null);
      const res = await fetch(`/api/messages?peer=${encodeURIComponent(handle)}`);
      if (res.ok) {
        const data = (await res.json()) as {
          peer: PublicProfileSummary;
          messages: DirectMessage[];
        };
        setActivePeer(data.peer);
        setMessages(data.messages);
        void refreshSocial();
      } else {
        setChatError("Could not open conversation.");
      }
    },
    [refreshSocial]
  );

  useEffect(() => {
    if (initialDmHandle) {
      void openThread(initialDmHandle);
    }
  }, [initialDmHandle, openThread]);

  // Poll active conversation every 4s
  useEffect(() => {
    if (tab !== "messages" || !activePeer) return;
    const id = setInterval(() => {
      fetch(`/api/messages?peer=${encodeURIComponent(activePeer.handle)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { messages?: DirectMessage[] } | null) => {
          if (d?.messages) setMessages(d.messages);
        })
        .catch(() => {});
    }, 4000);
    return () => clearInterval(id);
  }, [tab, activePeer]);

  // Search users in Friends tab
  useEffect(() => {
    if (tab !== "friends") return;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/friends?q=${encodeURIComponent(searchQuery.trim())}`
        );
        if (res.ok) {
          const data = (await res.json()) as {
            results?: PublicProfileSummary[];
          };
          setSearchResults(data.results ?? []);
        }
      } finally {
        setSearching(false);
      }
    }, 250);
    return () => clearTimeout(timer);
  }, [tab, searchQuery]);

  const stats = useMemo(() => {
    const rated = items.filter((i) => typeof i.rating === "number");
    const avgRating =
      rated.length > 0
        ? rated.reduce((s, i) => s + (i.rating ?? 0), 0) / rated.length
        : null;
    const topPicks = items.filter((i) => i.isTopPick);
    const yearsMap = new Map<number, WrappedItem[]>();
    for (const item of items) {
      const list = yearsMap.get(item.year) ?? [];
      list.push(item);
      yearsMap.set(item.year, list);
    }
    for (const yr of user.years) {
      if (!yearsMap.has(yr)) yearsMap.set(yr, []);
    }
    const years = Array.from(yearsMap.entries()).sort((a, b) => b[0] - a[0]);
    return { total: items.length, avgRating, topPicks, years };
  }, [items, user.years]);

  async function handleToggleFollow(handle: string) {
    const res = await fetch("/api/friends", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ handle }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as {
      following: boolean;
      friendStatus?: PublicProfileSummary["friendStatus"];
    };
    const nextStatus =
      data.friendStatus ?? (data.following ? "friends" : "none");
    setSearchResults((prev) =>
      prev.map((u) =>
        u.handle === handle
          ? { ...u, isFollowing: data.following, friendStatus: nextStatus }
          : u
      )
    );
    setFollowers((prev) =>
      prev.map((u) =>
        u.handle === handle
          ? { ...u, isFollowing: data.following, friendStatus: nextStatus }
          : u
      )
    );
    await refreshSocial();
  }

  async function handleRespondRequest(
    handle: string,
    action: "accept" | "decline"
  ) {
    const res = await fetch("/api/friends/respond", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ handle, action }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as {
      friendStatus: PublicProfileSummary["friendStatus"];
    };
    setSearchResults((prev) =>
      prev.map((u) =>
        u.handle === handle
          ? {
              ...u,
              isFollowing: data.friendStatus === "friends",
              friendStatus: data.friendStatus,
            }
          : u
      )
    );
    await refreshSocial();
  }

  async function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!activePeer || !draft.trim() || sending) return;
    setSending(true);
    setChatError(null);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: activePeer.handle, body: draft.trim() }),
      });
      const data = (await res.json()) as {
        message?: DirectMessage;
        error?: string;
      };
      if (!res.ok || !data.message) {
        setChatError(data.error || "Could not send message.");
        return;
      }
      setMessages((prev) => [...prev, data.message!]);
      setDraft("");
      void refreshSocial();
    } finally {
      setSending(false);
    }
  }

  async function handleDeleteMessage(id: string) {
    const res = await fetch(`/api/messages?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setMessages((prev) => prev.filter((m) => m.id !== id));
    }
  }

  async function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg(null);
    setProfileErr(null);
    try {
      const res = await fetch("/api/user/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: nameInput.trim(),
          handle: handleInput.trim(),
          bio: bioInput.trim(),
          isPublic,
        }),
      });
      const data = (await res.json()) as { user?: SafeUser; error?: string };
      if (!res.ok || !data.user) {
        setProfileErr(data.error || "Could not save profile.");
        return;
      }
      setUser(data.user);
      setHandleInput(data.user.handle);
      setProfileMsg("Profile updated!");
      router.refresh();
      setTimeout(() => setProfileMsg(null), 2500);
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleCopyProfileLink() {
    const url = `${window.location.origin}/u/${user.handle}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  }

  async function handleCreateAward(e: React.FormEvent) {
    e.preventDefault();
    if (!awardName.trim() || savingAward) return;
    setSavingAward(true);
    try {
      const res = await fetch("/api/awards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          year: awardYear,
          awardName: awardName.trim(),
          itemId: awardItemId || null,
          note: awardNote.trim() || undefined,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { award: PersonalAward };
        setAwards((prev) => [...prev, data.award]);
        setAwardName("");
        setAwardItemId("");
        setAwardNote("");
      }
    } finally {
      setSavingAward(false);
    }
  }

  async function handleDeleteAward(id: string) {
    const res = await fetch(`/api/awards?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setAwards((prev) => prev.filter((a) => a.id !== id));
    }
  }

  const profileUrlPath = `/u/${user.handle}`;

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top Bar */}
      <header className="flex w-full items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4 sm:px-10 lg:px-14">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/85 px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Wrapped
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setStatsYear(user.activeYear)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
          >
            <BarChart3 className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span className="hidden sm:inline">Stats</span>
          </button>

          <button
            type="button"
            onClick={() => setShareYear(user.activeYear)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
          >
            <Share2 className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span className="hidden sm:inline">Share</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopyProfileLink()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
          >
            {copiedLink ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span className="hidden sm:inline">Copy Link</span>
              </>
            )}
          </button>

          <Link
            href="/download"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span className="hidden sm:inline">Get Apps</span>
          </Link>

          <Link
            href={profileUrlPath}
            target="_blank"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span className="hidden sm:inline">Public View</span>
          </Link>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open settings"
            title="Settings"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)] sm:px-3"
          >
            <Settings className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span className="hidden sm:inline">Settings</span>
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 pt-8 pb-20 sm:px-10">
        {/* Letterboxd-style Profile Hero Card */}
        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 p-6 sm:p-8">
          <div className="flex flex-wrap items-start justify-between gap-6">
            <div className="flex items-start gap-4 sm:gap-5">
              <div className="relative shrink-0">
                <input
                  ref={avatarInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void handleAvatarSelected(e)}
                />
                <button
                  type="button"
                  disabled={savingAvatar}
                  onClick={() => avatarInputRef.current?.click()}
                  title="Change profile picture"
                  className="group relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] shadow-lg transition hover:border-[var(--accent)] sm:h-20 sm:w-20"
                  style={{
                    backgroundColor: "var(--accent-soft)",
                    color: "var(--accent)",
                  }}
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.displayName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span className="font-editorial text-2xl font-bold sm:text-3xl">
                      {getInitials(user.displayName)}
                    </span>
                  )}
                  <span className="absolute inset-0 flex items-center justify-center bg-black/55 text-white opacity-0 transition group-hover:opacity-100">
                    <Camera className="h-5 w-5" />
                  </span>
                </button>
                <div className="mt-1.5 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={savingAvatar}
                    onClick={() => avatarInputRef.current?.click()}
                    className="text-[10px] font-medium text-[var(--accent)] hover:underline"
                  >
                    {savingAvatar ? "Saving..." : user.avatarUrl ? "Change" : "Add photo"}
                  </button>
                  {user.avatarUrl && (
                    <button
                      type="button"
                      disabled={savingAvatar}
                      onClick={() => void handleRemoveAvatar()}
                      className="text-[10px] text-[var(--text-muted)] hover:text-rose-400"
                    >
                      Remove
                    </button>
                  )}
                </div>
                {avatarError && (
                  <p className="mt-1 max-w-[140px] text-center text-[10px] text-rose-400">
                    {avatarError}
                  </p>
                )}
              </div>

              <div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="font-editorial text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
                    {user.displayName}
                  </h1>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                      user.isPublic
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-400"
                        : "border-[var(--border-strong)] bg-[var(--bg-primary)] text-[var(--text-muted)]"
                    }`}
                  >
                    {user.isPublic ? (
                      <>
                        <Globe className="h-3 w-3" />
                        Public
                      </>
                    ) : (
                      <>
                        <Lock className="h-3 w-3" />
                        Private
                      </>
                    )}
                  </span>
                </div>

                <p className="font-mono-label mt-1 text-xs text-[var(--accent)]">
                  @{user.handle}
                </p>

                <p className="mt-2 max-w-xl text-sm text-[var(--text-secondary)]">
                  {user.bio || "Add a short bio in Edit Profile so friends know your taste."}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setTab("edit")}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              <Settings className="h-3.5 w-3.5 text-[var(--accent)]" />
              Edit Profile
            </button>
          </div>

          {/* Stats Strip */}
          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-[var(--border-subtle)] pt-6 sm:grid-cols-5">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/50 px-4 py-3">
              <p className="font-display-wide text-xl font-extrabold text-[var(--text-primary)]">
                {stats.total}
              </p>
              <p className="font-mono-label text-[10px] tracking-[0.14em] text-[var(--text-muted)] uppercase">
                Titles
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/50 px-4 py-3">
              <p className="font-display-wide flex items-center gap-1 text-xl font-extrabold text-amber-300">
                <Star className="h-4 w-4 fill-amber-300" />
                {stats.avgRating !== null ? stats.avgRating.toFixed(1) : "—"}
              </p>
              <p className="font-mono-label text-[10px] tracking-[0.14em] text-[var(--text-muted)] uppercase">
                Avg Rating
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/50 px-4 py-3">
              <p className="font-display-wide text-xl font-extrabold text-amber-300">
                {stats.topPicks.length}
              </p>
              <p className="font-mono-label text-[10px] tracking-[0.14em] text-[var(--text-muted)] uppercase">
                Picks
              </p>
            </div>
            <button
              type="button"
              onClick={() => setTab("friends")}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/50 px-4 py-3 text-left transition hover:border-[var(--accent)]"
            >
              <p className="font-display-wide text-xl font-extrabold text-[var(--text-primary)]">
                {followers.length}
              </p>
              <p className="font-mono-label text-[10px] tracking-[0.14em] text-[var(--text-muted)] uppercase">
                Followers
              </p>
            </button>
            <button
              type="button"
              onClick={() => setTab("friends")}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/50 px-4 py-3 text-left transition hover:border-[var(--accent)]"
            >
              <p className="font-display-wide text-xl font-extrabold text-[var(--text-primary)]">
                {following.length}
              </p>
              <p className="font-mono-label text-[10px] tracking-[0.14em] text-[var(--text-muted)] uppercase">
                Following
              </p>
            </button>
          </div>
        </section>

        {/* Full-Page Navigation Tabs */}
        <nav className="mt-6 flex gap-2 overflow-x-auto border-b border-[var(--border-subtle)]">
          {(
            [
              { id: "overview", label: "Overview" },
              {
                id: "awards",
                label: awards.length > 0 ? `Awards (${awards.length})` : "Awards",
              },
              {
                id: "friends",
                label:
                  incomingRequests.length > 0
                    ? `Friends (${following.length}) · ${incomingRequests.length} new`
                    : `Friends (${following.length})`,
              },
              {
                id: "messages",
                label:
                  unreadCount > 0 ? `Messages (${unreadCount})` : "Messages",
              },
              { id: "edit", label: "Edit Profile" },
            ] as const
          ).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`relative shrink-0 px-4 py-3 text-sm font-semibold whitespace-nowrap transition ${
                  active
                    ? "text-[var(--text-primary)]"
                    : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                }`}
              >
                {t.label}
                {active && (
                  <span
                    className="absolute right-0 bottom-0 left-0 h-[2px]"
                    style={{ backgroundColor: "var(--accent)" }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Tab Content */}
        <div className="mt-8">
          {/* OVERVIEW TAB */}
          {tab === "overview" && (
            <div className="space-y-10">
              {/* All-Time Picks */}
              <div>
                <p className="font-mono-label mb-4 flex items-center gap-1.5 text-[11px] tracking-[0.22em] text-amber-300 uppercase">
                  <Crown className="h-3.5 w-3.5 fill-amber-300" />
                  ALL-TIME PICKS
                </p>
                {stats.topPicks.length > 0 ? (
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-5">
                    {stats.topPicks.map((p) => (
                      <Link
                        key={p.id}
                        href={`/title/${p.id}`}
                        className="group flex flex-col"
                      >
                        <div className="relative aspect-[2/3] overflow-hidden rounded-xl border border-amber-400/75 bg-[var(--bg-card)] shadow-[0_0_20px_rgba(251,191,36,0.22)]">
                          {p.posterUrl ? (
                            <img
                              src={p.posterUrl}
                              alt={p.title}
                              className="h-full w-full object-cover transition group-hover:scale-105"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center p-3 text-center text-xs text-[var(--text-muted)]">
                              {p.title}
                            </div>
                          )}
                          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-black shadow">
                            <Crown className="h-3 w-3 fill-black" />
                            {p.year}
                          </span>
                        </div>
                        <p className="mt-2 truncate text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                          {p.title}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)] capitalize">
                          {p.category}
                          {typeof p.rating === "number" ? ` · ★ ${p.rating}` : ""}
                        </p>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 px-5 py-8 text-center text-xs text-[var(--text-muted)]">
                    Crown a title as Pick of the Year on its detail page to feature it here.
                  </div>
                )}
              </div>

              {/* Year-by-Year Archives */}
              <div>
                <p className="font-mono-label mb-4 text-[11px] tracking-[0.22em] text-[var(--text-muted)] uppercase">
                  YOUR WRAPPED YEARS
                </p>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {stats.years.map(([yr, yrItems]) => (
                    <div
                      key={yr}
                      className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-5"
                    >
                      <div className="flex items-baseline justify-between">
                        <h3 className="font-editorial text-2xl font-bold text-[var(--text-primary)]">
                          {yr} Wrapped
                        </h3>
                        <span className="font-mono-label text-xs text-[var(--accent)]">
                          {yrItems.length} {yrItems.length === 1 ? "title" : "titles"}
                        </span>
                      </div>
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {CATEGORIES.map((c) => {
                          const cnt = yrItems.filter((i) => i.category === c.id).length;
                          if (cnt === 0) return null;
                          return (
                            <span
                              key={c.id}
                              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                            >
                              {c.label}: {cnt}
                            </span>
                          );
                        })}
                        {yrItems.length === 0 && (
                          <span className="text-xs text-[var(--text-muted)]">
                            Empty archive
                          </span>
                        )}
                      </div>
                      <div className="mt-4 flex items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                        <button
                          type="button"
                          onClick={() => setStatsYear(yr)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
                        >
                          <BarChart3 className="h-3 w-3 text-[var(--accent)]" />
                          Stats
                        </button>
                        <button
                          type="button"
                          onClick={() => setShareYear(yr)}
                          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
                        >
                          <Share2 className="h-3 w-3 text-[var(--accent)]" />
                          Share
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recent Additions */}
              {items.length > 0 && (
                <div>
                  <p className="font-mono-label mb-4 text-[11px] tracking-[0.22em] text-[var(--text-muted)] uppercase">
                    RECENTLY ADDED
                  </p>
                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 md:grid-cols-5">
                    {[...items]
                      .sort((a, b) => b.addedAt.localeCompare(a.addedAt))
                      .slice(0, 10)
                      .map((item) => (
                        <Link
                          key={item.id}
                          href={`/title/${item.id}`}
                          className="group flex flex-col"
                        >
                          <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] transition group-hover:border-[var(--accent)]">
                            {item.posterUrl ? (
                              <img
                                src={item.posterUrl}
                                alt={item.title}
                                className="h-full w-full object-cover transition group-hover:scale-105"
                              />
                            ) : (
                              <div className="flex h-full items-center justify-center p-3 text-center text-xs text-[var(--text-muted)]">
                                {item.title}
                              </div>
                            )}
                            {item.isTopPick && (
                              <span className="absolute top-2 left-2 inline-flex items-center gap-0.5 rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-bold text-black shadow">
                                <Crown className="h-2.5 w-2.5 fill-black" />
                                Pick
                              </span>
                            )}
                          </div>
                          <p className="mt-2 truncate text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                            {item.title}
                          </p>
                          <p className="text-[11px] text-[var(--text-muted)]">
                            {item.year} · {item.category}
                          </p>
                        </Link>
                      ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* AWARDS TAB (Personal Oscars) */}
          {tab === "awards" && (
            <div className="grid gap-8 lg:grid-cols-12">
              <form
                onSubmit={handleCreateAward}
                className="space-y-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/75 p-5 lg:col-span-5"
              >
                <div>
                  <p className="font-mono-label flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-amber-300 uppercase">
                    <Trophy className="h-3.5 w-3.5" />
                    CREATE AWARD
                  </p>
                  <h2 className="font-display-wide mt-1 text-base font-bold text-[var(--text-primary)]">
                    Personal {awardYear} Awards
                  </h2>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {AWARD_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setAwardName(preset)}
                      className={`rounded-md border px-2 py-1 text-[10px] font-medium transition ${
                        awardName === preset
                          ? "border-amber-400 bg-amber-400/15 text-amber-300"
                          : "border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-amber-400/50 hover:text-amber-300"
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="font-mono-label mb-1 block text-[10px] tracking-[0.16em] text-[var(--text-muted)] uppercase">
                    Award Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={awardName}
                    onChange={(e) => setAwardName(e.target.value)}
                    placeholder="e.g. Best Soundtrack"
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] tracking-[0.16em] text-[var(--text-muted)] uppercase">
                      Year
                    </label>
                    <select
                      value={awardYear}
                      onChange={(e) => {
                        setAwardYear(Number(e.target.value));
                        setAwardItemId("");
                      }}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
                    >
                      {user.years.map((yr) => (
                        <option key={yr} value={yr}>
                          {yr}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-2">
                    <label className="font-mono-label mb-1 block text-[10px] tracking-[0.16em] text-[var(--text-muted)] uppercase">
                      Winner
                    </label>
                    <select
                      value={awardItemId}
                      onChange={(e) => setAwardItemId(e.target.value)}
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-2 text-xs text-[var(--text-primary)] focus:outline-none"
                    >
                      <option value="">Pick a title...</option>
                      {items
                        .filter((i) => i.year === awardYear)
                        .map((i) => (
                          <option key={i.id} value={i.id}>
                            {i.title} ({i.category})
                          </option>
                        ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="font-mono-label mb-1 block text-[10px] tracking-[0.16em] text-[var(--text-muted)] uppercase">
                    Why it won (optional)
                  </label>
                  <input
                    type="text"
                    maxLength={240}
                    value={awardNote}
                    onChange={(e) => setAwardNote(e.target.value)}
                    placeholder="e.g. That final episode score gave me chills."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingAward || !awardName.trim()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2.5 text-xs font-extrabold text-black transition hover:bg-amber-300 disabled:opacity-50"
                >
                  <Trophy className="h-3.5 w-3.5" />
                  {savingAward ? "Saving..." : "Crown Winner"}
                </button>
              </form>

              <div className="space-y-4 lg:col-span-7">
                <p className="font-mono-label text-[11px] tracking-[0.22em] text-amber-300 uppercase">
                  YOUR AWARD WINNERS ({awards.filter((a) => a.year === awardYear).length} IN {awardYear})
                </p>

                {awards.filter((a) => a.year === awardYear).length > 0 ? (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {awards
                      .filter((a) => a.year === awardYear)
                      .map((award) => {
                        const winner = items.find((i) => i.id === award.itemId);
                        return (
                          <div
                            key={award.id}
                            className="group relative flex items-start gap-3.5 rounded-2xl border border-amber-400/40 bg-[var(--bg-elevated)]/80 p-3.5 shadow-[0_0_24px_rgba(251,191,36,0.08)]"
                          >
                            {winner?.posterUrl ? (
                              <img
                                src={winner.posterUrl}
                                alt={winner.title}
                                className="h-20 w-14 shrink-0 rounded-lg border border-amber-400/40 object-cover"
                              />
                            ) : (
                              <div className="flex h-20 w-14 shrink-0 items-center justify-center rounded-lg border border-amber-400/30 bg-amber-400/10 text-amber-300">
                                <Trophy className="h-6 w-6" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="font-mono-label text-[10px] font-semibold tracking-[0.12em] text-amber-300 uppercase">
                                {award.awardName}
                              </p>
                              <p className="mt-1 truncate text-sm font-bold text-[var(--text-primary)]">
                                {winner ? winner.title : "Open Category"}
                              </p>
                              {award.note && (
                                <p className="mt-1 line-clamp-2 text-[11px] text-[var(--text-secondary)]">
                                  {award.note}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleDeleteAward(award.id)}
                              title="Remove award"
                              className="rounded-md p-1 text-[var(--text-muted)] opacity-60 transition hover:bg-rose-500/10 hover:text-rose-400 hover:opacity-100"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        );
                      })}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)]/35 px-6 py-16 text-center">
                    <Trophy className="mx-auto h-7 w-7 text-amber-300/60" />
                    <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                      No {awardYear} awards yet
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Pick a preset like &ldquo;Best Soundtrack&rdquo; or invent your own award on the left!
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* FRIENDS TAB */}
          {tab === "friends" && (
            <div className="space-y-6">
              <PushNotificationsCard compact />

              <div className="grid gap-8 lg:grid-cols-12">
              {/* Left: Requests, Search, Following, Followers */}
              <div className="space-y-6 lg:col-span-5">
                {incomingRequests.length > 0 && (
                  <div className="rounded-2xl border border-[var(--accent)]/45 bg-[var(--accent-soft)]/30 p-5">
                    <p className="font-mono-label mb-3 text-[10px] tracking-[0.2em] text-[var(--accent)] uppercase">
                      FRIEND REQUESTS ({incomingRequests.length})
                    </p>
                    <div className="space-y-2.5">
                      {incomingRequests.map((u) => (
                        <div
                          key={u.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/80 px-3.5 py-2.5"
                        >
                          <Link href={`/u/${u.handle}`} className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]">
                              {u.displayName}
                            </p>
                            <p className="truncate text-[11px] text-[var(--text-muted)]">
                              @{u.handle}
                            </p>
                          </Link>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleRespondRequest(u.handle, "accept")}
                              className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold"
                              style={{
                                backgroundColor: "var(--accent)",
                                color: "var(--accent-contrast)",
                              }}
                            >
                              <Check className="h-3.5 w-3.5" />
                              Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleRespondRequest(u.handle, "decline")}
                              className="inline-flex h-8 items-center rounded-lg border border-[var(--border-subtle)] px-2.5 text-[11px] font-medium text-[var(--text-secondary)] hover:border-rose-500/50 hover:text-rose-400"
                            >
                              Decline
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="relative">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Find friends by name or @handle..."
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] py-2.5 pr-3 pl-10 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                {/* Search / Discover */}
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 p-5">
                  <p className="font-mono-label mb-3 text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                    {searchQuery.trim() ? "SEARCH RESULTS" : "DISCOVER PEOPLE"}
                  </p>
                  {searching ? (
                    <p className="text-xs text-[var(--text-muted)]">Searching...</p>
                  ) : searchResults.length > 0 ? (
                    <div className="space-y-2.5">
                      {searchResults.map((u) => (
                        <div
                          key={u.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 px-3.5 py-2.5"
                        >
                          <Link href={`/u/${u.handle}`} className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]">
                              {u.displayName}
                            </p>
                            <p className="truncate text-[11px] text-[var(--text-muted)]">
                              @{u.handle}
                            </p>
                          </Link>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void openThread(u.handle)}
                              title="Message"
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                            </button>
                            {u.friendStatus === "pending_incoming" ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => void handleRespondRequest(u.handle, "accept")}
                                  className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-[11px] font-semibold"
                                  style={{
                                    backgroundColor: "var(--accent)",
                                    color: "var(--accent-contrast)",
                                  }}
                                >
                                  Accept
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleRespondRequest(u.handle, "decline")}
                                  className="inline-flex h-8 items-center rounded-lg border border-[var(--border-subtle)] px-2 text-[11px] text-[var(--text-muted)] hover:border-rose-500/50 hover:text-rose-400"
                                >
                                  Decline
                                </button>
                              </>
                            ) : (
                              <button
                                type="button"
                                onClick={() => void handleToggleFollow(u.handle)}
                                className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold ${
                                  u.friendStatus === "friends" ||
                                  u.friendStatus === "pending_outgoing" ||
                                  u.isFollowing
                                    ? "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                                    : "border-transparent"
                                }`}
                                style={
                                  u.friendStatus !== "friends" &&
                                  u.friendStatus !== "pending_outgoing" &&
                                  !u.isFollowing
                                    ? {
                                        backgroundColor: "var(--accent)",
                                        color: "var(--accent-contrast)",
                                      }
                                    : undefined
                                }
                              >
                                {u.friendStatus === "friends" || u.isFollowing ? (
                                  <>
                                    <UserCheck className="h-3.5 w-3.5 text-emerald-400" />
                                    Friends
                                  </>
                                ) : u.friendStatus === "pending_outgoing" ? (
                                  <>
                                    <UserCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                                    Requested
                                  </>
                                ) : (
                                  <>
                                    <UserPlus className="h-3.5 w-3.5" />
                                    Add Friend
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--text-muted)]">
                      No other public profiles yet — share your{" "}
                      <span className="text-[var(--accent)]">/u/{user.handle}</span>{" "}
                      link to invite friends!
                    </p>
                  )}
                </div>

                {outgoingRequests.length > 0 && (
                  <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 p-5">
                    <p className="font-mono-label mb-3 text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                      SENT REQUESTS ({outgoingRequests.length})
                    </p>
                    <div className="space-y-2">
                      {outgoingRequests.map((u) => (
                        <div
                          key={u.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <Link
                            href={`/u/${u.handle}`}
                            className="truncate text-[var(--text-primary)] hover:text-[var(--accent)]"
                          >
                            {u.displayName}{" "}
                            <span className="text-[var(--text-muted)]">
                              @{u.handle}
                            </span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => void handleToggleFollow(u.handle)}
                            className="rounded-md border border-[var(--border-subtle)] px-2 py-1 text-[10px] font-medium text-[var(--text-muted)] hover:border-rose-500/50 hover:text-rose-400"
                          >
                            Cancel
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Followers */}
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 p-5">
                  <p className="font-mono-label mb-3 text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                    FOLLOWERS ({followers.length})
                  </p>
                  {followers.length > 0 ? (
                    <div className="space-y-2">
                      {followers.map((u) => (
                        <div
                          key={u.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <Link
                            href={`/u/${u.handle}`}
                            className="truncate text-[var(--text-primary)] hover:text-[var(--accent)]"
                          >
                            {u.displayName}{" "}
                            <span className="text-[var(--text-muted)]">
                              @{u.handle}
                            </span>
                          </Link>
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleToggleFollow(u.handle)}
                              className="rounded-md border border-[var(--border-subtle)] px-2 py-1 text-[10px] font-semibold text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                            >
                              {u.isFollowing ? "Following" : "Follow Back"}
                            </button>
                            <button
                              type="button"
                              onClick={() => void openThread(u.handle)}
                              className="rounded-md border border-[var(--border-subtle)] p-1 text-[var(--accent)] hover:border-[var(--accent)]"
                              title="Message"
                            >
                              <MessageCircle className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--text-muted)]">
                      No followers yet.
                    </p>
                  )}
                </div>

                {/* Following */}
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/65 p-5">
                  <p className="font-mono-label mb-3 text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                    FOLLOWING ({following.length})
                  </p>
                  {following.length > 0 ? (
                    <div className="space-y-2">
                      {following.map((u) => (
                        <div
                          key={u.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <Link
                            href={`/u/${u.handle}`}
                            className="truncate text-[var(--text-primary)] hover:text-[var(--accent)]"
                          >
                            {u.displayName}{" "}
                            <span className="text-[var(--text-muted)]">
                              @{u.handle}
                            </span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => void openThread(u.handle)}
                            className="text-[11px] font-medium text-[var(--accent)] hover:underline"
                          >
                            Message
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-[var(--text-muted)]">
                      You aren&apos;t following anyone yet.
                    </p>
                  )}
                </div>
              </div>

              {/* Right: Friends Activity Feed */}
              <div className="lg:col-span-7">
                <p className="font-mono-label mb-4 text-[11px] tracking-[0.22em] text-[var(--text-muted)] uppercase">
                  FRIEND ACTIVITY
                </p>
                {activity.length > 0 ? (
                  <div className="space-y-3">
                    {activity.map((item) => (
                      <Link
                        key={item.id}
                        href={`/u/${item.userHandle}`}
                        className="flex items-center gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3.5 transition hover:border-[var(--accent)]"
                      >
                        {item.posterUrl ? (
                          <img
                            src={item.posterUrl}
                            alt={item.title}
                            className="h-16 w-11 shrink-0 rounded-md object-cover"
                          />
                        ) : (
                          <div className="flex h-16 w-11 shrink-0 items-center justify-center rounded-md bg-[var(--bg-card)] text-[9px] text-[var(--text-muted)]">
                            {item.title.slice(0, 2)}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs text-[var(--text-secondary)]">
                            <strong className="text-[var(--text-primary)]">
                              {item.userDisplayName}
                            </strong>{" "}
                            <span className="text-[var(--accent)]">
                              @{item.userHandle}
                            </span>{" "}
                            added to {item.year} {item.category}
                          </p>
                          <p className="mt-0.5 truncate text-sm font-semibold text-[var(--text-primary)]">
                            {item.title}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px]">
                            {item.isTopPick && (
                              <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                                <Crown className="h-3 w-3 fill-amber-300" />
                                Pick of {item.year}
                              </span>
                            )}
                            {typeof item.rating === "number" && (
                              <span className="inline-flex items-center gap-0.5 font-semibold text-amber-300">
                                <Star className="h-3 w-3 fill-amber-300" />
                                {item.rating}/10
                              </span>
                            )}
                            {item.memoryTag && (
                              <span className="text-[var(--text-muted)]">
                                {item.memoryTag}
                              </span>
                            )}
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)]/35 px-6 py-16 text-center">
                    <Users className="mx-auto h-7 w-7 text-[var(--text-muted)]" />
                    <p className="mt-3 text-sm font-semibold text-[var(--text-primary)]">
                      No friend activity yet
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Add friends on the left to see their latest movies, anime, games &amp; ratings right here.
                    </p>
                  </div>
                )}
              </div>
              </div>
            </div>
          )}

          {/* MESSAGES TAB (Side-by-side Inbox & Live Chat) */}
          {tab === "messages" && (
            <div className="grid min-h-[480px] gap-4 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 lg:grid-cols-12">
              {/* Conversations List */}
              <aside className="border-b border-[var(--border-subtle)] p-4 lg:col-span-4 lg:border-r lg:border-b-0">
                <p className="font-mono-label mb-3 text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                  INBOX
                </p>
                {conversations.length > 0 ? (
                  <div className="space-y-1.5">
                    {conversations.map((c) => {
                      const active = activePeer?.handle === c.user.handle;
                      return (
                        <button
                          key={c.user.id}
                          type="button"
                          onClick={() => void openThread(c.user.handle)}
                          className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                            active
                              ? "border-[var(--accent)] bg-[var(--accent-soft)]/50"
                              : "border-transparent bg-[var(--bg-primary)]/40 hover:border-[var(--border-strong)]"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                              {c.user.displayName}{" "}
                              <span className="font-normal text-[var(--text-muted)]">
                                @{c.user.handle}
                              </span>
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                              {c.lastMessage.senderId === user.id ? "You: " : ""}
                              {c.lastMessage.body}
                            </p>
                          </div>
                          {c.unreadCount > 0 && (
                            <span
                              className="flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold"
                              style={{
                                backgroundColor: "var(--accent)",
                                color: "var(--accent-contrast)",
                              }}
                            >
                              {c.unreadCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-[var(--text-muted)]">
                    No conversations yet. Pick a friend from the Friends tab to say hi!
                  </p>
                )}
              </aside>

              {/* Active Chat Thread */}
              <div className="flex flex-col p-4 lg:col-span-8">
                {activePeer ? (
                  <>
                    <div className="mb-3 flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
                      <Link
                        href={`/u/${activePeer.handle}`}
                        className="text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
                      >
                        {activePeer.displayName}{" "}
                        <span className="text-xs font-normal text-[var(--text-muted)]">
                          @{activePeer.handle}
                        </span>
                      </Link>
                    </div>

                    <div className="no-scrollbar max-h-[380px] flex-1 space-y-2.5 overflow-y-auto pr-1">
                      {messages.length === 0 ? (
                        <p className="py-12 text-center text-xs text-[var(--text-muted)]">
                          Start the chat — share a favorite movie, show, or game!
                        </p>
                      ) : (
                        messages.map((m) => {
                          const isMine = m.senderId === user.id;
                          return (
                            <div
                              key={m.id}
                              className={`group flex items-end gap-1.5 ${
                                isMine ? "justify-end" : "justify-start"
                              }`}
                            >
                              {isMine && (
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteMessage(m.id)}
                                  title="Delete message"
                                  className="text-[var(--text-muted)] opacity-0 transition group-hover:opacity-100 hover:text-rose-400"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              )}
                              <div
                                className={`max-w-[75%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed whitespace-pre-wrap ${
                                  isMine
                                    ? ""
                                    : "border border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-primary)]"
                                }`}
                                style={
                                  isMine
                                    ? {
                                        backgroundColor: "var(--accent)",
                                        color: "var(--accent-contrast)",
                                      }
                                    : undefined
                                }
                              >
                                {m.body}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {chatError && (
                      <p className="mt-2 text-xs text-rose-400">{chatError}</p>
                    )}

                    <form
                      onSubmit={handleSendMessage}
                      className="mt-3 flex items-center gap-2 border-t border-[var(--border-subtle)] pt-3"
                    >
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        maxLength={2000}
                        placeholder={`Message @${activePeer.handle}...`}
                        className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={sending || !draft.trim()}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition disabled:opacity-40"
                        style={{
                          backgroundColor: "var(--accent)",
                          color: "var(--accent-contrast)",
                        }}
                      >
                        <Send className="h-4 w-4" />
                      </button>
                    </form>
                  </>
                ) : (
                  <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
                    <MessageCircle className="h-8 w-8 text-[var(--text-muted)]" />
                    <p className="mt-3 text-sm font-medium text-[var(--text-primary)]">
                      Select a conversation
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Or open the Friends tab to message someone new.
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* EDIT PROFILE TAB */}
          {tab === "edit" && (
            <div className="mx-auto max-w-xl space-y-6">
              <PushNotificationsCard />

              <form
                onSubmit={handleSaveProfile}
                className="space-y-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/75 p-6 sm:p-8"
              >
              <div>
                <h2 className="font-display-wide text-lg font-bold text-[var(--text-primary)]">
                  Edit Your Profile
                </h2>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  Customize how friends see you at{" "}
                  <span className="text-[var(--accent)]">/u/{handleInput || user.handle}</span>
                </p>
              </div>

              <div>
                <label className="font-mono-label mb-1.5 block text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                  Display Name
                </label>
                <input
                  type="text"
                  required
                  maxLength={40}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label className="font-mono-label mb-1.5 block text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                  @Handle
                </label>
                <div className="flex items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 focus-within:border-[var(--accent)]">
                  <span className="text-sm text-[var(--text-muted)]">@</span>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={24}
                    value={handleInput}
                    onChange={(e) =>
                      setHandleInput(
                        e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, "")
                      )
                    }
                    className="w-full bg-transparent py-2.5 pl-1 text-sm text-[var(--text-primary)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-mono-label mb-1.5 block text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                  Bio
                </label>
                <textarea
                  rows={3}
                  maxLength={120}
                  value={bioInput}
                  onChange={(e) => setBioInput(e.target.value)}
                  placeholder="Tell friends about your taste in movies, anime, series, and games..."
                  className="w-full resize-none rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <button
                type="button"
                onClick={() => setIsPublic((v) => !v)}
                className="flex w-full items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/70 p-4 text-left"
              >
                <div>
                  <p className="text-xs font-semibold text-[var(--text-primary)]">
                    Public Profile
                  </p>
                  <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                    {isPublic
                      ? "Anyone with your link can view your years, follow you, and send messages."
                      : "Private — hidden from search and friends."}
                  </p>
                </div>
                <span
                  className={`inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition ${
                    isPublic ? "" : "bg-[var(--border-strong)]"
                  }`}
                  style={isPublic ? { backgroundColor: "var(--accent)" } : undefined}
                >
                  <span
                    className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${
                      isPublic ? "translate-x-4" : "translate-x-0"
                    }`}
                  />
                </span>
              </button>

              {profileErr && <p className="text-xs text-rose-400">{profileErr}</p>}
              {profileMsg && <p className="text-xs text-emerald-400">{profileMsg}</p>}

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="rounded-xl px-5 py-2.5 text-xs font-semibold transition disabled:opacity-50"
                  style={{
                    backgroundColor: "var(--accent)",
                    color: "var(--accent-contrast)",
                  }}
                >
                  {savingProfile ? "Saving..." : "Save Profile"}
                </button>
              </div>
              </form>
            </div>
          )}
        </div>
      </main>

      {/* Stats & Story Card Modal */}
      <StatsModal
        open={statsYear !== null}
        onClose={() => setStatsYear(null)}
        displayName={user.displayName}
        year={statsYear ?? user.activeYear}
        palette={user.preferences.palette}
        items={items.filter((i) => i.year === (statsYear ?? user.activeYear))}
      />

      {/* Share Links Modal */}
      <ShareModal
        open={shareYear !== null}
        onClose={() => setShareYear(null)}
        displayName={user.displayName}
        handle={user.handle}
        isPublic={user.isPublic}
        year={shareYear ?? user.activeYear}
        onTogglePublic={async (next) => {
          const res = await fetch("/api/user/preferences", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ isPublic: next }),
          });
          if (res.ok) {
            const data = (await res.json()) as { user?: SafeUser };
            if (data.user) {
              setUser(data.user);
              setIsPublic(data.user.isPublic);
            }
          }
        }}
      />

      {/* Settings Drawer (moved here from main dashboard header) */}
      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        user={user}
        activeYear={user.activeYear}
        activeCategory={user.preferences.visibleCategories[0] ?? "movies"}
        onUpdateUser={async (updates) => {
          const res = await fetch("/api/user/preferences", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(updates),
          });
          const data = (await res.json()) as { user?: SafeUser; error?: string };
          if (!res.ok) return data.error || "Could not save changes.";
          if (data.user) {
            setUser(data.user);
            setNameInput(data.user.displayName);
            setHandleInput(data.user.handle);
            setBioInput(data.user.bio ?? "");
            setIsPublic(data.user.isPublic);
          }
          router.refresh();
          return null;
        }}
        onLogout={async () => {
          await fetch("/api/auth/logout", { method: "POST" });
          router.push("/");
          router.refresh();
        }}
        onDataImported={async () => {
          router.refresh();
        }}
      />
    </div>
  );
}

"use client";

import {
  ArrowLeft,
  Crown,
  ExternalLink,
  Loader2,
  MessageCircle,
  Search,
  Send,
  Star,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import type {
  ConversationSummary,
  DirectMessage,
  FriendActivityItem,
  PublicProfileSummary,
} from "@/lib/types";

interface FriendsModalProps {
  open: boolean;
  onClose: () => void;
  currentUserId: string;
  initialTab?: "activity" | "friends" | "messages";
  initialPeerHandle?: string | null;
  onUnreadChange?: (count: number) => void;
}

export function FriendsModal({
  open,
  onClose,
  currentUserId,
  initialTab = "activity",
  initialPeerHandle = null,
  onUnreadChange,
}: FriendsModalProps) {
  const [tab, setTab] = useState<"activity" | "friends" | "messages">(initialTab);
  const [loading, setLoading] = useState(false);

  // Friends & Activity
  const [following, setFollowing] = useState<PublicProfileSummary[]>([]);
  const [followers, setFollowers] = useState<PublicProfileSummary[]>([]);
  const [activity, setActivity] = useState<FriendActivityItem[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<PublicProfileSummary[]>([]);
  const [searching, setSearching] = useState(false);

  // Messages
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activePeer, setActivePeer] = useState<PublicProfileSummary | null>(null);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  useBodyScrollLock(open);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [fRes, mRes] = await Promise.all([
        fetch("/api/friends"),
        fetch("/api/messages"),
      ]);
      if (fRes.ok) {
        const fData = (await fRes.json()) as {
          following?: PublicProfileSummary[];
          followers?: PublicProfileSummary[];
          activity?: FriendActivityItem[];
          unreadCount?: number;
        };
        setFollowing(fData.following ?? []);
        setFollowers(fData.followers ?? []);
        setActivity(fData.activity ?? []);
        if (typeof fData.unreadCount === "number") {
          onUnreadChange?.(fData.unreadCount);
        }
      }
      if (mRes.ok) {
        const mData = (await mRes.json()) as {
          conversations?: ConversationSummary[];
          unreadCount?: number;
        };
        setConversations(mData.conversations ?? []);
        if (typeof mData.unreadCount === "number") {
          onUnreadChange?.(mData.unreadCount);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [onUnreadChange]);

  const openThread = useCallback(async (handle: string) => {
    setChatError(null);
    setTab("messages");
    const res = await fetch(`/api/messages?peer=${encodeURIComponent(handle)}`);
    if (res.ok) {
      const data = (await res.json()) as {
        peer: PublicProfileSummary;
        messages: DirectMessage[];
      };
      setActivePeer(data.peer);
      setMessages(data.messages);
      // Refresh unread badge
      fetch("/api/friends?mode=unread")
        .then((r) => (r.ok ? r.json() : null))
        .then((d: { unreadCount?: number } | null) => {
          if (d && typeof d.unreadCount === "number") {
            onUnreadChange?.(d.unreadCount);
          }
        })
        .catch(() => {});
    } else {
      setChatError("Could not open conversation.");
    }
  }, [onUnreadChange]);

  useEffect(() => {
    if (!open) return;
    setTab(initialPeerHandle ? "messages" : initialTab);
    setActivePeer(null);
    void loadOverview();
    if (initialPeerHandle) {
      void openThread(initialPeerHandle);
    }
  }, [open, initialTab, initialPeerHandle, loadOverview, openThread]);

  // Poll active conversation every 4s
  useEffect(() => {
    if (!open || tab !== "messages" || !activePeer) return;
    const interval = setInterval(() => {
      fetch(`/api/messages?peer=${encodeURIComponent(activePeer.handle)}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { messages?: DirectMessage[] } | null) => {
          if (data?.messages) setMessages(data.messages);
        })
        .catch(() => {});
    }, 4000);
    return () => clearInterval(interval);
  }, [open, tab, activePeer]);

  // Search users by @handle or name
  useEffect(() => {
    if (!open || tab !== "friends") return;
    const q = searchQuery.trim();
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/friends?q=${encodeURIComponent(q)}`);
        if (res.ok) {
          const data = (await res.json()) as { results?: PublicProfileSummary[] };
          setSearchResults(data.results ?? []);
        }
      } finally {
        setSearching(false);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [open, tab, searchQuery]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  async function handleToggleFollow(handle: string) {
    const res = await fetch("/api/friends", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ handle }),
    });
    if (!res.ok) return;
    const data = (await res.json()) as { following: boolean };
    setSearchResults((prev) =>
      prev.map((u) => (u.handle === handle ? { ...u, isFollowing: data.following } : u))
    );
    void loadOverview();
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
      const data = (await res.json()) as { message?: DirectMessage; error?: string };
      if (!res.ok || !data.message) {
        setChatError(data.error || "Could not send message.");
        return;
      }
      setMessages((prev) => [...prev, data.message!]);
      setDraft("");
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

  const totalUnread = conversations.reduce((s, c) => s + c.unreadCount, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <div
        className="fixed inset-0 touch-none bg-black/75 backdrop-blur-xs"
        onClick={onClose}
        onWheel={(e) => e.preventDefault()}
        onTouchMove={(e) => e.preventDefault()}
      />

      <div className="relative z-10 flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-4 sm:px-6">
          <div>
            <p className="font-mono-label flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-[var(--accent)] uppercase">
              <Users className="h-3.5 w-3.5" />
              COMMUNITY &amp; INBOX
            </p>
            <h2 className="font-display-wide mt-1 text-base font-bold text-[var(--text-primary)] sm:text-lg">
              Friends &amp; Messages
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close friends"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 border-b border-[var(--border-subtle)] px-5 pt-2 sm:px-6">
          {(
            [
              { id: "activity", label: "Activity" },
              { id: "friends", label: `Friends (${following.length})` },
              {
                id: "messages",
                label: totalUnread > 0 ? `Messages (${totalUnread})` : "Messages",
              },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                if (t.id !== "messages") setActivePeer(null);
              }}
              className={`relative px-3 py-2.5 text-xs font-semibold transition ${
                tab === t.id
                  ? "text-[var(--text-primary)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
              }`}
            >
              {t.label}
              {tab === t.id && (
                <span
                  className="absolute right-0 bottom-0 left-0 h-[2px]"
                  style={{ backgroundColor: "var(--accent)" }}
                />
              )}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="no-scrollbar flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">
          {loading && tab === "activity" ? (
            <div className="flex items-center justify-center py-10 text-xs text-[var(--text-muted)]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[var(--accent)]" />
              Loading...
            </div>
          ) : tab === "activity" ? (
            activity.length > 0 ? (
              <div className="space-y-3">
                {activity.map((item) => (
                  <Link
                    key={item.id}
                    href={`/u/${item.userHandle}`}
                    onClick={onClose}
                    className="flex items-center gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 p-3 transition hover:border-[var(--accent)]"
                  >
                    {item.posterUrl ? (
                      <img
                        src={item.posterUrl}
                        alt={item.title}
                        className="h-14 w-10 shrink-0 rounded-md object-cover"
                      />
                    ) : (
                      <div className="flex h-14 w-10 shrink-0 items-center justify-center rounded-md bg-[var(--bg-card)] text-[9px] text-[var(--text-muted)]">
                        {item.title.slice(0, 2)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        <strong className="text-[var(--text-primary)]">
                          {item.userDisplayName}
                        </strong>{" "}
                        <span className="text-[var(--accent)]">@{item.userHandle}</span>{" "}
                        added to {item.year} {item.category}
                      </p>
                      <p className="mt-0.5 truncate text-sm font-semibold text-[var(--text-primary)]">
                        {item.title}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[10px]">
                        {item.isTopPick && (
                          <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                            <Crown className="h-3 w-3 fill-amber-300" />
                            Pick of {item.year}
                          </span>
                        )}
                        {typeof item.rating === "number" && (
                          <span className="inline-flex items-center gap-0.5 font-semibold text-amber-300">
                            <Star className="h-2.5 w-2.5 fill-amber-300" />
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
              <div className="rounded-xl border border-dashed border-[var(--border-subtle)] px-5 py-10 text-center">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  No friend activity yet
                </p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  Search for friends in the Friends tab to see their picks &amp; ratings here.
                </p>
                <button
                  type="button"
                  onClick={() => setTab("friends")}
                  className="mt-4 rounded-lg px-3.5 py-1.5 text-xs font-semibold"
                  style={{
                    backgroundColor: "var(--accent)",
                    color: "var(--accent-contrast)",
                  }}
                >
                  Find Friends
                </button>
              </div>
            )
          ) : tab === "friends" ? (
            <div className="space-y-5">
              {/* Search Users */}
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Find friends by name or @handle..."
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] py-2.5 pr-3 pl-9 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              {/* Search Results */}
              <div>
                <p className="font-mono-label mb-2 text-[10px] tracking-[0.18em] text-[var(--text-muted)] uppercase">
                  {searchQuery.trim() ? "SEARCH RESULTS" : "DISCOVER PUBLIC PROFILES"}
                </p>
                {searching ? (
                  <p className="py-3 text-xs text-[var(--text-muted)]">Searching...</p>
                ) : searchResults.length > 0 ? (
                  <div className="space-y-2">
                    {searchResults.map((u) => (
                      <div
                        key={u.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 px-3.5 py-2.5"
                      >
                        <Link
                          href={`/u/${u.handle}`}
                          onClick={onClose}
                          className="min-w-0 flex-1"
                        >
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
                            title="Send message"
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleFollow(u.handle)}
                            className={`inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition ${
                              u.isFollowing
                                ? "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                                : "border-transparent"
                            }`}
                            style={
                              !u.isFollowing
                                ? {
                                    backgroundColor: "var(--accent)",
                                    color: "var(--accent-contrast)",
                                  }
                                : undefined
                            }
                          >
                            {u.isFollowing ? (
                              <>
                                <UserCheck className="h-3.5 w-3.5" />
                                Following
                              </>
                            ) : (
                              <>
                                <UserPlus className="h-3.5 w-3.5" />
                                Follow
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="py-2 text-xs text-[var(--text-muted)]">
                    No other public profiles found yet. Share your `/u/@handle` link to invite friends!
                  </p>
                )}
              </div>

              {/* Following & Followers */}
              {(following.length > 0 || followers.length > 0) && (
                <div className="grid gap-4 border-t border-[var(--border-subtle)] pt-4 sm:grid-cols-2">
                  <div>
                    <p className="font-mono-label mb-2 text-[10px] tracking-[0.18em] text-[var(--text-muted)] uppercase">
                      FOLLOWING ({following.length})
                    </p>
                    <div className="space-y-1.5">
                      {following.map((u) => (
                        <div
                          key={u.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <Link
                            href={`/u/${u.handle}`}
                            onClick={onClose}
                            className="inline-flex min-w-0 items-center gap-1 truncate text-[var(--text-primary)] hover:text-[var(--accent)]"
                          >
                            {u.displayName}{" "}
                            <span className="text-[10px] text-[var(--text-muted)]">
                              @{u.handle}
                            </span>
                            <ExternalLink className="h-3 w-3 shrink-0 opacity-60" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => void openThread(u.handle)}
                            className="text-[var(--accent)] hover:underline"
                          >
                            Message
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="font-mono-label mb-2 text-[10px] tracking-[0.18em] text-[var(--text-muted)] uppercase">
                      FOLLOWERS ({followers.length})
                    </p>
                    <div className="space-y-1.5">
                      {followers.map((u) => (
                        <div
                          key={u.id}
                          className="flex items-center justify-between gap-2 text-xs"
                        >
                          <Link
                            href={`/u/${u.handle}`}
                            onClick={onClose}
                            className="truncate text-[var(--text-primary)] hover:text-[var(--accent)]"
                          >
                            {u.displayName}{" "}
                            <span className="text-[10px] text-[var(--text-muted)]">
                              @{u.handle}
                            </span>
                          </Link>
                          <button
                            type="button"
                            onClick={() => void openThread(u.handle)}
                            className="text-[var(--accent)] hover:underline"
                          >
                            Message
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : activePeer ? (
            <div className="flex h-[52vh] flex-col">
              <div className="mb-3 flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-2.5">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setActivePeer(null);
                      void loadOverview();
                    }}
                    className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <Link
                    href={`/u/${activePeer.handle}`}
                    onClick={onClose}
                    className="text-sm font-semibold text-[var(--text-primary)] hover:text-[var(--accent)]"
                  >
                    {activePeer.displayName}{" "}
                    <span className="text-xs font-normal text-[var(--text-muted)]">
                      @{activePeer.handle}
                    </span>
                  </Link>
                </div>
              </div>

              <div className="no-scrollbar flex-1 space-y-2.5 overflow-y-auto overscroll-contain pr-1">
                {messages.length === 0 ? (
                  <p className="py-10 text-center text-xs text-[var(--text-muted)]">
                    Start the conversation — recommend a movie, anime, or game!
                  </p>
                ) : (
                  messages.map((m) => {
                    const isMine = m.senderId === currentUserId;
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
                            className="opacity-0 transition group-hover:opacity-100 text-[var(--text-muted)] hover:text-rose-400"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                        <div
                          className={`max-w-[78%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed whitespace-pre-wrap ${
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
                  className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={sending || !draft.trim()}
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition disabled:opacity-40"
                  style={{
                    backgroundColor: "var(--accent)",
                    color: "var(--accent-contrast)",
                  }}
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </div>
          ) : conversations.length > 0 ? (
            <div className="space-y-2">
              {conversations.map((c) => (
                <button
                  key={c.user.id}
                  type="button"
                  onClick={() => void openThread(c.user.handle)}
                  className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 px-4 py-3 text-left transition hover:border-[var(--accent)]"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                      {c.user.displayName}{" "}
                      <span className="font-normal text-[var(--text-muted)]">
                        @{c.user.handle}
                      </span>
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                      {c.lastMessage.senderId === currentUserId ? "You: " : ""}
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
              ))}
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] px-5 py-10 text-center">
              <MessageCircle className="mx-auto h-6 w-6 text-[var(--text-muted)]" />
              <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">
                No messages yet
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Find a friend or click Message on any `/u/@handle` profile to start chatting.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

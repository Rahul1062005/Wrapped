"use client";

import {
  BarChart3,
  Calendar,
  Crown,
  ExternalLink,
  Globe,
  Lock,
  MessageCircle,
  NotebookPen,
  Play,
  Sparkles,
  Star,
  Trophy,
  User,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import {
  CATEGORIES,
  getAllSections,
  getCategoryMeta,
  getSectionsForCategory,
} from "@/lib/catalog";
import type {
  CategoryId,
  PersonalAward,
  PublicProfileSummary,
  PublicWrappedItem,
  TasteMatchResult,
  UserPreferences,
} from "@/lib/types";
import { FriendsModal } from "./FriendsModal";
import { LongArrow } from "./LongArrow";
import { SectionBanner } from "./SectionBanner";
import { StatsModal } from "./StatsModal";

interface PublicProfileClientProps {
  initialProfile: PublicProfileSummary;
  years: number[];
  preferences: UserPreferences;
  items: PublicWrappedItem[];
  awards: PersonalAward[];
  tasteMatch: TasteMatchResult | null;
  privateBlocked: boolean;
  viewerUserId: string | null;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function PublicProfileClient({
  initialProfile,
  years,
  preferences,
  items,
  awards,
  tasteMatch,
  privateBlocked,
  viewerUserId,
}: PublicProfileClientProps) {
  const [profile, setProfile] = useState(initialProfile);
  const [selectedYear, setSelectedYear] = useState<number>(
    years[0] ?? new Date().getFullYear()
  );
  const visibleCategories = useMemo(
    () =>
      CATEGORIES.filter((c) => preferences.visibleCategories.includes(c.id)),
    [preferences.visibleCategories]
  );
  const [activeCategory, setActiveCategory] = useState<CategoryId>(
    visibleCategories[0]?.id ?? "movies"
  );
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({});
  const [selectedItem, setSelectedItem] = useState<PublicWrappedItem | null>(
    null
  );
  const [showTrailer, setShowTrailer] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [dmOpen, setDmOpen] = useState(false);
  const [followBusy, setFollowBusy] = useState(false);

  useBodyScrollLock(Boolean(selectedItem) || statsOpen);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-palette", preferences.palette);
    root.setAttribute("data-mode", preferences.appearance);
  }, [preferences.palette, preferences.appearance]);

  const yearItems = useMemo(
    () => items.filter((i) => i.year === selectedYear),
    [items, selectedYear]
  );
  const allTimePicks = useMemo(
    () => items.filter((i) => i.isTopPick),
    [items]
  );

  const allSections = getAllSections(
    preferences.sectionOverrides,
    preferences.customSections
  );
  const categorySections = getSectionsForCategory(
    activeCategory,
    preferences.visibleSections,
    preferences.sectionOverrides,
    preferences.customSections
  );

  const activeCategoryMeta = getCategoryMeta(activeCategory);
  const currentCatIdx = visibleCategories.findIndex((c) => c.id === activeCategory);
  const nextCategoryMeta =
    visibleCategories.length > 1
      ? visibleCategories[(currentCatIdx + 1) % visibleCategories.length]
      : null;

  async function handleFollowToggle() {
    if (!viewerUserId) return;
    setFollowBusy(true);
    try {
      const res = await fetch("/api/friends", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ handle: profile.handle }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          following: boolean;
          followersCount: number;
          friendStatus?: PublicProfileSummary["friendStatus"];
        };
        setProfile((prev) => ({
          ...prev,
          isFollowing: data.following,
          friendStatus: data.friendStatus ?? (data.following ? "friends" : "none"),
          followersCount: data.followersCount,
        }));
      }
    } finally {
      setFollowBusy(false);
    }
  }

  async function handleRespondRequest(action: "accept" | "decline") {
    if (!viewerUserId) return;
    setFollowBusy(true);
    try {
      const res = await fetch("/api/friends/respond", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ handle: profile.handle, action }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          friendStatus: PublicProfileSummary["friendStatus"];
          followersCount: number;
        };
        setProfile((prev) => ({
          ...prev,
          isFollowing: data.friendStatus === "friends",
          friendStatus: data.friendStatus,
          followersCount: data.followersCount,
        }));
      }
    } finally {
      setFollowBusy(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top Bar */}
      <header className="flex w-full items-center justify-between gap-3 px-5 pt-5 sm:px-10 sm:pt-7 lg:px-14">
        <Link
          href="/"
          className="font-mono-label text-[11px] tracking-[0.22em] text-[var(--text-secondary)] uppercase hover:text-[var(--accent)]"
        >
          WRAPPED · @{profile.handle.toUpperCase()}
        </Link>

        <div className="flex items-center gap-2">
          {!privateBlocked && (
            <button
              type="button"
              onClick={() => setStatsOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
            >
              <BarChart3 className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span className="hidden sm:inline">Stats</span>
            </button>
          )}
          <Link
            href={viewerUserId ? "/profile" : "/"}
            className="inline-flex h-9 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-xs font-medium text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            {viewerUserId ? "My Profile" : "Sign In"}
          </Link>
        </div>
      </header>

      {/* Profile Hero */}
      <section className="w-full px-5 pt-6 pb-8 sm:px-10 lg:px-14">
        <div className="flex flex-wrap items-start justify-between gap-6 border-t border-[var(--border-subtle)] pt-8">
          <div className="flex items-start gap-4 sm:gap-5">
            <div
              className="font-editorial flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] text-2xl font-bold shadow-lg sm:h-20 sm:w-20 sm:text-3xl"
              style={{
                backgroundColor: "var(--accent-soft)",
                color: "var(--accent)",
              }}
            >
              {profile.avatarUrl ? (
                <img
                  src={profile.avatarUrl}
                  alt={profile.displayName}
                  className="h-full w-full object-cover"
                />
              ) : (
                getInitials(profile.displayName)
              )}
            </div>
            <div>
              <h1 className="font-editorial text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
                {profile.displayName}
              </h1>
              <p className="font-mono-label mt-0.5 text-xs text-[var(--accent)]">
                @{profile.handle}
              </p>
              {profile.bio && (
                <p className="mt-2 max-w-xl text-sm text-[var(--text-secondary)]">
                  {profile.bio}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-[var(--text-secondary)]">
                <span>
                  <strong className="text-[var(--text-primary)]">
                    {profile.followersCount}
                  </strong>{" "}
                  Followers
                </span>
                <span>
                  <strong className="text-[var(--text-primary)]">
                    {profile.followingCount}
                  </strong>{" "}
                  Following
                </span>
                {!privateBlocked && (
                  <span>
                    <strong className="text-[var(--text-primary)]">
                      {items.length}
                    </strong>{" "}
                    Titles across {years.length} {years.length === 1 ? "year" : "years"}
                  </span>
                )}
              </div>

              {/* Taste Match % Compatibility Badge */}
              {tasteMatch && tasteMatch.score !== null && (
                <div className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-xl border border-[var(--accent)]/45 bg-[var(--accent-soft)]/50 px-3 py-1.5 text-xs">
                  <span className="inline-flex items-center gap-1 font-extrabold text-[var(--accent)]">
                    <Sparkles className="h-3.5 w-3.5" />
                    {tasteMatch.score}% Taste Match
                  </span>
                  {(tasteMatch.sharedTitles.length > 0 ||
                    tasteMatch.sharedGenres.length > 0) && (
                    <span className="text-[11px] text-[var(--text-secondary)]">
                      You both love{" "}
                      {[
                        ...tasteMatch.sharedTitles.slice(0, 2),
                        ...tasteMatch.sharedGenres.slice(0, 2),
                      ].join(", ")}
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>

          {profile.isSelf ? (
            <Link
              href="/profile"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition"
              style={{
                backgroundColor: "var(--accent)",
                color: "var(--accent-contrast)",
              }}
            >
              Manage Profile
            </Link>
          ) : viewerUserId ? (
            <div className="flex flex-wrap items-center gap-2">
              {profile.friendStatus === "pending_incoming" ? (
                <>
                  <button
                    type="button"
                    disabled={followBusy}
                    onClick={() => void handleRespondRequest("accept")}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition disabled:opacity-50"
                    style={{
                      backgroundColor: "var(--accent)",
                      color: "var(--accent-contrast)",
                    }}
                  >
                    <UserCheck className="h-4 w-4" />
                    Accept Request
                  </button>
                  <button
                    type="button"
                    disabled={followBusy}
                    onClick={() => void handleRespondRequest("decline")}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 text-xs font-semibold text-[var(--text-secondary)] transition hover:border-rose-500/50 hover:text-rose-400 disabled:opacity-50"
                  >
                    Decline
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  disabled={followBusy}
                  onClick={() => void handleFollowToggle()}
                  className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold transition disabled:opacity-50 ${
                    profile.friendStatus === "friends" ||
                    profile.friendStatus === "pending_outgoing" ||
                    profile.isFollowing
                      ? "border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                      : "border-transparent"
                  }`}
                  style={
                    profile.friendStatus !== "friends" &&
                    profile.friendStatus !== "pending_outgoing" &&
                    !profile.isFollowing
                      ? {
                          backgroundColor: "var(--accent)",
                          color: "var(--accent-contrast)",
                        }
                      : undefined
                  }
                >
                  {profile.friendStatus === "friends" || profile.isFollowing ? (
                    <>
                      <UserCheck className="h-4 w-4 text-emerald-400" />
                      Friends
                    </>
                  ) : profile.friendStatus === "pending_outgoing" ? (
                    <>
                      <UserCheck className="h-4 w-4 text-[var(--accent)]" />
                      Request Sent
                    </>
                  ) : (
                    <>
                      <UserPlus className="h-4 w-4" />
                      Add Friend
                    </>
                  )}
                </button>
              )}
              <Link
                href={`/profile?dm=${encodeURIComponent(profile.handle)}`}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-4 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <MessageCircle className="h-4 w-4 text-[var(--accent)]" />
                Message
              </Link>
            </div>
          ) : null}
        </div>

        {/* Private profile block */}
        {privateBlocked && (
          <div className="mx-auto mt-14 max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-8 text-center">
            <Lock className="mx-auto h-7 w-7 text-[var(--accent)]" />
            <h2 className="mt-3 text-lg font-bold text-[var(--text-primary)]">
              This profile is private
            </h2>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              @{profile.handle} has turned off public profile viewing.
            </p>
          </div>
        )}

        {/* All-Time Picks row */}
        {!privateBlocked && allTimePicks.length > 0 && (
          <div className="mt-8 border-t border-[var(--border-subtle)] pt-6">
            <p className="font-mono-label mb-3 flex items-center gap-1.5 text-[10px] tracking-[0.22em] text-amber-300 uppercase">
              <Crown className="h-3.5 w-3.5 fill-amber-300" />
              ALL-TIME PICKS
            </p>
            <div className="no-scrollbar flex gap-3.5 overflow-x-auto pb-2">
              {allTimePicks.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setShowTrailer(false);
                    setSelectedItem(p);
                  }}
                  className="group w-28 shrink-0 text-left sm:w-32"
                >
                  <div className="relative aspect-[2/3] overflow-hidden rounded-lg border border-amber-400/70 bg-[var(--bg-card)] shadow-[0_0_16px_rgba(251,191,36,0.2)]">
                    {p.posterUrl ? (
                      <img
                        src={p.posterUrl}
                        alt={p.title}
                        className="h-full w-full object-cover transition group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center p-2 text-center text-[10px] text-[var(--text-muted)]">
                        {p.title}
                      </div>
                    )}
                    <span className="absolute top-1.5 left-1.5 inline-flex items-center gap-0.5 rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-bold text-black">
                      <Crown className="h-2.5 w-2.5 fill-black" />
                      {p.year}
                    </span>
                  </div>
                  <p className="mt-1.5 truncate text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                    {p.title}
                  </p>
                </button>
              ))}
            </div>
          </div>
        )}
      </section>

      {!privateBlocked && (
        <>
          {/* Year + Category Sticky Nav */}
          <nav className="sticky top-0 z-30 border-y border-[var(--border-subtle)] bg-[var(--bg-primary)]/90 backdrop-blur-md">
            <div className="no-scrollbar flex w-full items-center justify-between gap-4 overflow-x-auto px-5 sm:px-10 lg:px-14">
              <div className="flex items-center gap-6 sm:gap-8">
                {visibleCategories.map((cat) => {
                  const count = yearItems.filter((i) => i.category === cat.id).length;
                  const active = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setActiveCategory(cat.id);
                        setExpandedMap({});
                      }}
                      className={`relative shrink-0 py-3.5 text-[13px] font-medium whitespace-nowrap transition sm:text-[15px] ${
                        active
                          ? "text-[var(--text-primary)]"
                          : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                      }`}
                    >
                      <span>{cat.label}</span>
                      <span className="ml-1.5 text-xs text-[var(--text-muted)]">
                        {count}
                      </span>
                      {active && (
                        <span
                          className="absolute right-0 bottom-0 left-0 h-[2px]"
                          style={{ backgroundColor: "var(--accent)" }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <div className="flex shrink-0 items-center gap-1.5 py-2">
                {years.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => {
                      setSelectedYear(yr);
                      setExpandedMap({});
                    }}
                    className={`rounded-md border px-2.5 py-1 text-xs font-semibold transition ${
                      selectedYear === yr
                        ? "border-transparent"
                        : "border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                    }`}
                    style={
                      selectedYear === yr
                        ? {
                            backgroundColor: "var(--accent)",
                            color: "var(--accent-contrast)",
                          }
                        : undefined
                    }
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>
          </nav>

          {/* Sections */}
          <main className="w-full px-5 pt-10 pb-20 sm:px-10 sm:pt-12 lg:px-14">
            <div className="mx-auto w-full max-w-[990px]">
              <div className="text-center">
                <p className="font-mono-label text-[11px] tracking-[0.26em] text-[var(--accent)] uppercase">
                  {selectedYear} · CATEGORY
                </p>
                <div className="mt-2 flex justify-center">
                  <button
                    type="button"
                    onClick={() => {
                      if (nextCategoryMeta) {
                        setActiveCategory(nextCategoryMeta.id);
                        setExpandedMap({});
                      }
                    }}
                    className="group relative inline-flex items-center gap-3 pb-1.5"
                  >
                    <span className="font-editorial text-[2.35rem] font-bold text-[var(--text-primary)] group-hover:text-[var(--accent)] sm:text-[2.85rem]">
                      {activeCategoryMeta.label}
                    </span>
                    {nextCategoryMeta && (
                      <LongArrow
                        direction="right"
                        className="h-5 w-9 text-[var(--text-muted)] transition group-hover:translate-x-2 group-hover:text-[var(--accent)]"
                        strokeWidth={1.85}
                      />
                    )}
                  </button>
                </div>
              </div>

              <div className="mt-8 space-y-5">
                {/* Personal Awards Showcase for Selected Year */}
                {awards.filter((a) => a.year === selectedYear).length > 0 && (
                  <div className="mb-8 rounded-2xl border border-amber-400/35 bg-[var(--bg-elevated)]/65 p-5">
                    <p className="font-mono-label mb-3.5 flex items-center gap-1.5 text-[10px] tracking-[0.22em] text-amber-300 uppercase">
                      <Trophy className="h-3.5 w-3.5" />
                      {selectedYear} PERSONAL AWARDS
                    </p>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {awards
                        .filter((a) => a.year === selectedYear)
                        .map((award) => {
                          const winner = items.find((i) => i.id === award.itemId);
                          return (
                            <button
                              key={award.id}
                              type="button"
                              onClick={() => {
                                if (winner) {
                                  setShowTrailer(false);
                                  setSelectedItem(winner);
                                }
                              }}
                              className="flex items-center gap-3 rounded-xl border border-amber-400/30 bg-[var(--bg-primary)]/60 p-2.5 text-left transition hover:border-amber-400"
                            >
                              {winner?.posterUrl ? (
                                <img
                                  src={winner.posterUrl}
                                  alt={winner.title}
                                  className="h-14 w-10 shrink-0 rounded object-cover"
                                />
                              ) : (
                                <div className="flex h-14 w-10 shrink-0 items-center justify-center rounded bg-amber-400/10 text-amber-300">
                                  <Trophy className="h-4 w-4" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p className="font-mono-label truncate text-[9px] font-semibold tracking-[0.12em] text-amber-300 uppercase">
                                  {award.awardName}
                                </p>
                                <p className="truncate text-xs font-bold text-[var(--text-primary)]">
                                  {winner ? winner.title : "Winner"}
                                </p>
                                {award.note && (
                                  <p className="truncate text-[10px] text-[var(--text-muted)]">
                                    {award.note}
                                  </p>
                                )}
                              </div>
                            </button>
                          );
                        })}
                    </div>
                  </div>
                )}

                {categorySections.map((sec) => {
                  const secItems = yearItems.filter(
                    (i) => i.category === activeCategory && i.section === sec.key
                  );
                  return (
                    <SectionBanner
                      key={sec.key}
                      section={sec}
                      year={selectedYear}
                      category={activeCategory}
                      items={secItems}
                      expanded={Boolean(expandedMap[sec.key])}
                      readOnly
                      onToggle={() =>
                        setExpandedMap((prev) => ({
                          ...prev,
                          [sec.key]: !prev[sec.key],
                        }))
                      }
                      onItemClick={(clicked) => {
                        setShowTrailer(false);
                        setSelectedItem(clicked);
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </main>
        </>
      )}

      <footer className="mt-auto border-t border-[var(--border-subtle)] px-5 py-7 sm:px-10 lg:px-14">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span>
            {profile.displayName} (@{profile.handle}) · Wrapped
          </span>
          <Link href="/" className="text-[var(--accent)] hover:underline">
            Create your own Wrapped
          </Link>
        </div>
      </footer>

      {/* Title Detail Dialog */}
      {selectedItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
          <div
            className="fixed inset-0 touch-none bg-black/80 backdrop-blur-sm"
            onClick={() => {
              setShowTrailer(false);
              setSelectedItem(null);
            }}
            onWheel={(e) => e.preventDefault()}
            onTouchMove={(e) => e.preventDefault()}
          />

          <div className="relative z-10 flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-2xl">
            <div className="flex items-center justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-3.5 sm:px-6">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="font-mono-label rounded border px-2 py-0.5 text-[10px] font-semibold tracking-[0.16em] uppercase"
                  style={{
                    color: "var(--accent)",
                    borderColor: "var(--accent-soft)",
                    backgroundColor: "var(--accent-soft)",
                  }}
                >
                  {getCategoryMeta(selectedItem.category).label}
                </span>
                <span className="rounded border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
                  {allSections.find((s) => s.key === selectedItem.section)?.getTitle(selectedItem.year) ?? selectedItem.section}
                </span>
                {selectedItem.isTopPick && (
                  <span className="inline-flex items-center gap-1 rounded border border-amber-400/50 bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300 uppercase">
                    <Crown className="h-3 w-3 fill-amber-300" />
                    Pick of {selectedItem.year}
                  </span>
                )}
                {typeof selectedItem.rating === "number" && (
                  <span className="inline-flex items-center gap-1 rounded border border-amber-400/40 bg-black/30 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                    <Star className="h-3 w-3 fill-amber-300" />
                    {selectedItem.rating}/10
                  </span>
                )}
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => {
                  setShowTrailer(false);
                  setSelectedItem(null);
                }}
                className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="no-scrollbar overflow-y-auto overscroll-contain p-5 sm:p-7">
              <div className="grid gap-6 sm:grid-cols-12 sm:gap-8">
                <div className="sm:col-span-4">
                  <div className="aspect-[2/3] w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-lg">
                    {selectedItem.posterUrl ? (
                      <img
                        src={selectedItem.posterUrl}
                        alt={selectedItem.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center p-4 text-center font-editorial text-lg text-[var(--text-muted)]">
                        {selectedItem.title}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-5 sm:col-span-8">
                  <div>
                    <h2 className="font-display-wide text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
                      {selectedItem.title}
                    </h2>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                        {selectedItem.releaseYear}
                      </span>
                      {selectedItem.language && (
                        <span className="inline-flex items-center gap-1.5">
                          <Globe className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                          {selectedItem.language}
                        </span>
                      )}
                      {selectedItem.creator && (
                        <span className="inline-flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                          {selectedItem.creator}
                        </span>
                      )}
                    </div>
                    {selectedItem.memoryTag && (
                      <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent)]">
                        <Sparkles className="h-3.5 w-3.5" />
                        {selectedItem.memoryTag}
                      </p>
                    )}
                  </div>

                  <p className="border-t border-[var(--border-subtle)] pt-4 text-sm leading-relaxed text-[var(--text-primary)]/90">
                    {selectedItem.synopsis}
                  </p>

                  {selectedItem.personalNote && (
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 p-4">
                      <p className="font-mono-label flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                        <NotebookPen className="h-3.5 w-3.5 text-[var(--accent)]" />
                        {profile.displayName}&apos;s Note
                      </p>
                      <p className="mt-2 text-sm whitespace-pre-line text-[var(--text-primary)]/90">
                        {selectedItem.personalNote}
                      </p>
                    </div>
                  )}

                  {selectedItem.cast.length > 0 && (
                    <div className="border-t border-[var(--border-subtle)] pt-4">
                      <p className="font-mono-label mb-3 flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                        <Users className="h-3.5 w-3.5 text-[var(--accent)]" />
                        CAST &amp; CREDITS
                      </p>
                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {selectedItem.cast.slice(0, 6).map((m, idx) => (
                          <div
                            key={`${m.name}-${idx}`}
                            className="flex items-center gap-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)]/50 p-2.5"
                          >
                            {m.imageUrl ? (
                              <img
                                src={m.imageUrl}
                                alt={m.name}
                                className="h-9 w-9 shrink-0 rounded object-cover"
                              />
                            ) : (
                              <div
                                className="font-mono-label flex h-9 w-9 shrink-0 items-center justify-center rounded text-[10px] font-semibold"
                                style={{
                                  backgroundColor: "var(--accent-soft)",
                                  color: "var(--accent)",
                                }}
                              >
                                {getInitials(m.name)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                                {m.name}
                              </p>
                              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                                {m.role}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {selectedItem.trailerYoutubeId && (
                    <div className="border-t border-[var(--border-subtle)] pt-4">
                      <div className="flex items-center justify-between">
                        <p className="font-mono-label text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                          TRAILER
                        </p>
                        <a
                          href={
                            selectedItem.trailerUrl ||
                            `https://www.youtube.com/watch?v=${selectedItem.trailerYoutubeId}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs text-[var(--accent)] hover:underline"
                        >
                          YouTube <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                      {showTrailer ? (
                        <div className="mt-3 aspect-video overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black">
                          <iframe
                            src={`https://www.youtube.com/embed/${selectedItem.trailerYoutubeId}?autoplay=1&rel=0`}
                            title={`${selectedItem.title} Trailer`}
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                            className="h-full w-full"
                          />
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setShowTrailer(true)}
                          className="group relative mt-3 aspect-video w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black"
                        >
                          <img
                            src={`https://i.ytimg.com/vi/${selectedItem.trailerYoutubeId}/hqdefault.jpg`}
                            alt={`${selectedItem.title} Trailer`}
                            className="h-full w-full object-cover opacity-85 transition group-hover:scale-105 group-hover:opacity-100"
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                            <span className="flex h-12 w-16 items-center justify-center rounded-xl bg-[#ff0000] text-white shadow-xl">
                              <Play className="h-6 w-6 fill-white" />
                            </span>
                          </div>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <StatsModal
        open={statsOpen}
        onClose={() => setStatsOpen(false)}
        displayName={profile.displayName}
        year={selectedYear}
        palette={preferences.palette}
        items={yearItems}
      />

      {viewerUserId && dmOpen && (
        <FriendsModal
          open={dmOpen}
          onClose={() => setDmOpen(false)}
          currentUserId={viewerUserId}
          initialTab="messages"
          initialPeerHandle={profile.handle}
        />
      )}
    </div>
  );
}

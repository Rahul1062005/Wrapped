"use client";

import {
  BarChart3,
  Calendar,
  Crown,
  ExternalLink,
  Globe,
  NotebookPen,
  Play,
  Sparkles,
  Star,
  User,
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
  PublicWrappedItem,
  UserPreferences,
} from "@/lib/types";
import { LongArrow } from "./LongArrow";
import { SectionBanner } from "./SectionBanner";
import { StatsModal } from "./StatsModal";

interface SharedWrappedClientProps {
  year: number;
  owner: {
    displayName: string;
    preferences: UserPreferences;
  };
  items: PublicWrappedItem[];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function SharedWrappedClient({
  year,
  owner,
  items,
}: SharedWrappedClientProps) {
  const visibleCategories = useMemo(
    () =>
      CATEGORIES.filter((c) =>
        owner.preferences.visibleCategories.includes(c.id)
      ),
    [owner.preferences.visibleCategories]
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

  useBodyScrollLock(Boolean(selectedItem) || statsOpen);

  // Apply owner's saved theme palette & appearance mode
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-palette", owner.preferences.palette);
    root.setAttribute("data-mode", owner.preferences.appearance);
  }, [owner.preferences.palette, owner.preferences.appearance]);

  useEffect(() => {
    if (!selectedItem) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setShowTrailer(false);
        setSelectedItem(null);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedItem]);

  const activeCategoryMeta = getCategoryMeta(activeCategory);
  const currentCategoryIndex = visibleCategories.findIndex(
    (c) => c.id === activeCategory
  );
  const nextCategoryMeta =
    visibleCategories.length > 1
      ? visibleCategories[
          (currentCategoryIndex + 1) % visibleCategories.length
        ]
      : null;

  const allSections = getAllSections(
    owner.preferences.sectionOverrides,
    owner.preferences.customSections
  );
  const categorySections = getSectionsForCategory(
    activeCategory,
    owner.preferences.visibleSections,
    owner.preferences.sectionOverrides,
    owner.preferences.customSections
  );

  const allExpanded =
    categorySections.length > 0 &&
    categorySections.every((sec) => Boolean(expandedMap[sec.key]));

  function toggleAllSections() {
    const nextState = !allExpanded;
    const updated: Record<string, boolean> = { ...expandedMap };
    for (const sec of categorySections) {
      updated[sec.key] = nextState;
    }
    setExpandedMap(updated);
  }

  const enabledCategorySummary = useMemo(() => {
    const labels = visibleCategories.map((c) => c.label);
    if (labels.length <= 1) return labels[0] ?? "Media";
    if (labels.length === 2) return `${labels[0]} and ${labels[1]}`;
    return `${labels.slice(0, -1).join(", ")}, and ${labels[labels.length - 1]}`;
  }, [visibleCategories]);

  const selectedCatMeta = selectedItem
    ? getCategoryMeta(selectedItem.category)
    : null;
  const selectedSectionMeta = selectedItem
    ? allSections.find((s) => s.key === selectedItem.section)
    : null;
  const selectedYoutubeSearch = selectedItem
    ? `https://www.youtube.com/results?search_query=${encodeURIComponent(
        `${selectedItem.title} ${selectedItem.releaseYear !== "—" ? selectedItem.releaseYear : ""} official trailer`
      )}`
    : "";

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top Bar */}
      <header className="flex w-full items-center justify-between gap-3 px-5 pt-5 sm:px-10 sm:pt-7 lg:px-14">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="font-mono-label truncate text-[11px] tracking-[0.22em] text-[var(--text-secondary)] uppercase sm:text-xs">
            {owner.displayName.toUpperCase()} · {year} WRAPPED
          </span>
          <span
            className="font-mono-label hidden shrink-0 rounded border px-2 py-0.5 text-[9px] tracking-[0.16em] uppercase sm:inline-block"
            style={{
              color: "var(--accent)",
              borderColor: "var(--accent-soft)",
              backgroundColor: "var(--accent-soft)",
            }}
          >
            Read-Only
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => setStatsOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
          >
            <BarChart3 className="h-3.5 w-3.5 text-[var(--accent)]" />
            Stats
          </button>
          <Link
            href="/"
            className="inline-flex h-9 shrink-0 items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
          >
            Open Wrapped
          </Link>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative w-full px-5 pt-5 pb-10 sm:px-10 sm:pt-7 sm:pb-12 lg:px-14">
        <div className="border-t border-[var(--border-subtle)] pt-9 sm:pt-12">
          <div className="max-w-5xl">
            <h1 className="font-editorial text-[2.45rem] leading-[1.06] font-semibold tracking-[-0.02em] text-[var(--text-primary)] sm:text-[3.55rem] lg:text-[4.1rem]">
              {owner.displayName}&apos;s
              <br />
              <span
                className="font-medium italic"
                style={{ color: "var(--accent)" }}
              >
                {year} Wrapped
              </span>
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-[1.65] text-[var(--text-secondary)] sm:mt-5 sm:text-[16px]">
              A curated year in review across {enabledCategorySummary} — shared
              as a read-only snapshot.
            </p>
          </div>
        </div>
      </section>

      {/* Sticky Category Tabs Bar */}
      <nav className="sticky top-0 z-30 border-y border-[var(--border-subtle)] bg-[var(--bg-primary)]/90 backdrop-blur-md">
        <div className="no-scrollbar flex w-full items-center gap-6 overflow-x-auto px-5 sm:gap-8 sm:px-10 lg:px-14">
          {visibleCategories.map((cat) => {
            const count = items.filter((i) => i.category === cat.id).length;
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
      </nav>

      {/* Active Category Header + Sections */}
      <main className="w-full px-5 pt-10 pb-20 sm:px-10 sm:pt-12 lg:px-14">
        <div className="mx-auto w-full max-w-[990px]">
          <div className="text-center">
            <p className="font-mono-label text-[11px] tracking-[0.26em] text-[var(--accent)] uppercase">
              CATEGORY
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
                title={
                  nextCategoryMeta
                    ? `Next: ${nextCategoryMeta.label}`
                    : undefined
                }
                className="group relative inline-flex cursor-pointer items-center gap-3 pb-1.5 outline-none transition-all duration-300 ease-out hover:scale-[1.06]"
              >
                <span className="font-editorial text-[2.35rem] font-bold tracking-[-0.015em] text-[var(--text-primary)] transition-colors duration-300 group-hover:text-[var(--accent)] sm:text-[2.85rem]">
                  {activeCategoryMeta.label}
                </span>
                {nextCategoryMeta && (
                  <LongArrow
                    direction="right"
                    className="h-5 w-9 text-[var(--text-muted)] transition-all duration-300 group-hover:translate-x-2 group-hover:text-[var(--accent)]"
                    strokeWidth={1.85}
                  />
                )}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] origin-left scale-x-0 transition-transform duration-300 ease-out group-hover:scale-x-100"
                  style={{
                    backgroundColor: "var(--accent)",
                    boxShadow: "0 0 12px var(--accent)",
                  }}
                />
              </button>
            </div>
            <p className="mt-2.5 text-[13px] text-[var(--text-secondary)] sm:text-[15px]">
              {activeCategoryMeta.description}
            </p>
          </div>

          <div className="mt-5 flex justify-end border-b border-[var(--border-subtle)] pb-4">
            <button
              type="button"
              onClick={toggleAllSections}
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 px-4 py-1.5 text-[13px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              {allExpanded ? "Collapse All" : "Expand All"}
            </button>
          </div>

          <div className="mt-7 space-y-5">
            {categorySections.map((sec) => {
              const sectionItems = items.filter(
                (item) =>
                  item.category === activeCategory && item.section === sec.key
              );
              return (
                <SectionBanner
                  key={sec.key}
                  section={sec}
                  year={year}
                  category={activeCategory}
                  items={sectionItems}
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

      {/* Footer */}
      <footer className="mt-auto border-t border-[var(--border-subtle)] px-5 py-7 sm:px-10 lg:px-14">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span>
            {owner.displayName}&apos;s {year} Wrapped · Shared Snapshot
          </span>
          <Link href="/" className="text-[var(--accent)] hover:underline">
            Create your own Wrapped
          </Link>
        </div>
      </footer>

      {/* Read-only Title Detail Modal */}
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
            <div className="flex items-center justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-3.5 sm:px-6">
              <div className="flex flex-wrap items-center gap-2">
                {selectedCatMeta && (
                  <span
                    className="font-mono-label rounded border px-2 py-0.5 text-[10px] font-semibold tracking-[0.16em] uppercase"
                    style={{
                      color: "var(--accent)",
                      borderColor: "var(--accent-soft)",
                      backgroundColor: "var(--accent-soft)",
                    }}
                  >
                    {selectedCatMeta.label}
                  </span>
                )}
                {selectedSectionMeta && (
                  <span className="rounded border border-[var(--border-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
                    {selectedSectionMeta.getTitle(year)}
                  </span>
                )}
                {selectedItem.isTopPick && (
                  <span className="inline-flex items-center gap-1 rounded border border-amber-400/50 bg-amber-400/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300 uppercase">
                    <Crown className="h-3 w-3 fill-amber-300" />
                    Pick of {year}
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
                aria-label="Close details"
                onClick={() => {
                  setShowTrailer(false);
                  setSelectedItem(null);
                }}
                className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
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
                    <h2 className="font-display-wide text-2xl leading-tight font-extrabold text-[var(--text-primary)] sm:text-3xl">
                      {selectedItem.title}
                    </h2>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                        {selectedItem.releaseYear}
                      </span>
                      {(selectedItem.language || selectedItem.subgenre) && (
                        <span className="inline-flex items-center gap-1.5">
                          <Globe className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                          {[selectedItem.language, selectedItem.subgenre]
                            .filter(Boolean)
                            .join(" · ")}
                        </span>
                      )}
                      {selectedItem.creator && (
                        <span className="inline-flex items-center gap-1.5">
                          <User className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                          {selectedItem.creator}
                        </span>
                      )}
                    </div>

                    {selectedItem.genres.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {selectedItem.genres.map((genre) => (
                          <span
                            key={genre}
                            className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)]/70 px-2 py-0.5 text-[11px] text-[var(--text-secondary)]"
                          >
                            {genre}
                          </span>
                        ))}
                      </div>
                    )}

                    {selectedItem.memoryTag && (
                      <p className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-2.5 py-1 text-xs font-medium text-[var(--accent)]">
                        <Sparkles className="h-3.5 w-3.5" />
                        {selectedItem.memoryTag}
                      </p>
                    )}
                  </div>

                  <div className="border-t border-[var(--border-subtle)] pt-4">
                    <p className="font-mono-label text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                      SYNOPSIS
                    </p>
                    <p className="mt-2 text-sm leading-relaxed text-[var(--text-primary)]/90">
                      {selectedItem.synopsis}
                    </p>
                  </div>

                  {selectedItem.personalNote && (
                    <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 p-4">
                      <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
                        <NotebookPen className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <p className="font-mono-label text-[10px] tracking-[0.2em] uppercase">
                          {owner.displayName}&apos;s Note
                        </p>
                      </div>
                      <p className="mt-2 text-sm leading-relaxed whitespace-pre-line text-[var(--text-primary)]/90">
                        {selectedItem.personalNote}
                      </p>
                    </div>
                  )}

                  {selectedItem.cast.length > 0 && (
                    <div className="border-t border-[var(--border-subtle)] pt-4">
                      <div className="flex items-center gap-1.5 text-[var(--text-muted)]">
                        <Users className="h-3.5 w-3.5 text-[var(--accent)]" />
                        <p className="font-mono-label text-[10px] tracking-[0.2em] uppercase">
                          CAST &amp; CREDITS
                        </p>
                      </div>
                      <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                        {selectedItem.cast.slice(0, 6).map((member, idx) => (
                          <div
                            key={`${member.name}-${idx}`}
                            className="flex items-center gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)]/50 p-2.5"
                          >
                            {member.imageUrl ? (
                              <img
                                src={member.imageUrl}
                                alt={member.name}
                                className="h-9 w-9 shrink-0 rounded-md object-cover"
                              />
                            ) : (
                              <div
                                className="font-mono-label flex h-9 w-9 shrink-0 items-center justify-center rounded-md text-[10px] font-semibold"
                                style={{
                                  backgroundColor: "var(--accent-soft)",
                                  color: "var(--accent)",
                                }}
                              >
                                {getInitials(member.name)}
                              </div>
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                                {member.name}
                              </p>
                              <p className="truncate text-[11px] text-[var(--text-secondary)]">
                                {member.role}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Trailer Preview */}
                  <div className="border-t border-[var(--border-subtle)] pt-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-mono-label text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                        TRAILER
                      </p>
                      <a
                        href={selectedItem.trailerUrl || selectedYoutubeSearch}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent)] hover:underline"
                      >
                        Open on YouTube
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>

                    {selectedItem.trailerYoutubeId &&
                      (showTrailer ? (
                        <div className="mt-3 aspect-video w-full overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black">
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
                            className="h-full w-full object-cover opacity-85 transition duration-300 group-hover:scale-105 group-hover:opacity-100"
                          />
                          <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                            <span className="flex h-12 w-16 items-center justify-center rounded-xl bg-[#ff0000] text-white shadow-xl transition group-hover:scale-110">
                              <Play className="h-6 w-6 fill-white" />
                            </span>
                          </div>
                        </button>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      <StatsModal
        open={statsOpen}
        onClose={() => setStatsOpen(false)}
        displayName={owner.displayName}
        year={year}
        palette={owner.preferences.palette}
        items={items}
      />
    </div>
  );
}

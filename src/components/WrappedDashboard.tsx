"use client";

import {
  ArrowLeftRight,
  BarChart3,
  Calendar,
  Dices,
  Plus,
  Search,
  Settings,
  Share2,
  Users,
  X,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  CATEGORIES,
  type SectionMeta,
  getCategoryMeta,
  getSectionsForCategory,
} from "@/lib/catalog";
import type {
  CategoryId,
  SafeUser,
  SectionKey,
  UserPreferences,
  WrappedItem,
} from "@/lib/types";
import { AddTitleModal } from "./AddTitleModal";
import { CompareYearsModal } from "./CompareYearsModal";
import { FriendsModal } from "./FriendsModal";
import { LongArrow } from "./LongArrow";
import { SectionBanner } from "./SectionBanner";
import { SettingsDrawer } from "./SettingsDrawer";
import { ShareModal } from "./ShareModal";
import { StatsModal } from "./StatsModal";
import { SurpriseMeModal } from "./SurpriseMeModal";

interface WrappedDashboardProps {
  initialUser: SafeUser;
  initialItems: WrappedItem[];
  onLoggedOut: () => void;
}

type SortMode = "rank" | "rating" | "newest" | "release" | "title";
type FilterMode = "all" | "top-picks" | "rewatches";

export function WrappedDashboard({
  initialUser,
  initialItems,
  onLoggedOut,
}: WrappedDashboardProps) {
  const [user, setUser] = useState<SafeUser>(initialUser);
  const [items, setItems] = useState<WrappedItem[]>(initialItems);
  const [activeYear, setActiveYear] = useState<number>(initialUser.activeYear);

  const visibleCategories = useMemo(
    () =>
      CATEGORIES.filter((c) =>
        user.preferences.visibleCategories.includes(c.id)
      ),
    [user.preferences.visibleCategories]
  );

  const [activeCategory, setActiveCategory] = useState<CategoryId>(
    visibleCategories[0]?.id ?? "movies"
  );
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({});
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [surpriseOpen, setSurpriseOpen] = useState(false);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [yearMenuOpen, setYearMenuOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [newYearInput, setNewYearInput] = useState("");
  const [addModalSection, setAddModalSection] =
    useState<SectionMeta | null>(null);

  // Archive search, filter & sort state
  const [searchQuery, setSearchQuery] = useState("");
  const [genreFilter, setGenreFilter] = useState<string>("all");
  const [filterMode, setFilterMode] = useState<FilterMode>("all");
  const [sortMode, setSortMode] = useState<SortMode>("rank");

  // Restore exact category, open section tile & scroll position when returning from a detail page
  // (works for both "Back to [Category]" button AND browser Back button)
  useEffect(() => {
    const STORAGE_KEY = "wrapped_return_state";
    const params = new URLSearchParams(window.location.search);
    const catParam = params.get("category") as CategoryId | null;
    const sectionParam = params.get("section");

    let saved: {
      category?: CategoryId;
      expandedMap?: Record<string, boolean>;
      scrollY?: number;
    } | null = null;
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        saved = JSON.parse(raw) as {
          category?: CategoryId;
          expandedMap?: Record<string, boolean>;
          scrollY?: number;
        };
        window.sessionStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      saved = null;
    }

    const nextCategory =
      catParam && user.preferences.visibleCategories.includes(catParam)
        ? catParam
        : saved?.category &&
          user.preferences.visibleCategories.includes(saved.category)
        ? saved.category
        : null;

    if (nextCategory) {
      setActiveCategory(nextCategory);
    }

    if (saved?.expandedMap && Object.keys(saved.expandedMap).length > 0) {
      setExpandedMap(
        sectionParam
          ? { ...saved.expandedMap, [sectionParam]: true }
          : saved.expandedMap
      );
    } else if (sectionParam) {
      setExpandedMap({ [sectionParam]: true });
    }

    if (catParam || sectionParam) {
      window.history.replaceState({}, "", "/");
    }

    const restoreScrollY =
      typeof saved?.scrollY === "number" && saved.scrollY > 0
        ? saved.scrollY
        : null;

    // Always sync fresh items from DB (prevents stale Router Cache crowns/ratings)
    void fetch(`/api/auth/me?year=${activeYear}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { user?: SafeUser; items?: WrappedItem[] } | null) => {
        if (data?.user) setUser(data.user);
        if (data?.items) setItems(data.items);
      })
      .finally(() => {
        if (restoreScrollY !== null) {
          requestAnimationFrame(() => {
            requestAnimationFrame(() => {
              window.scrollTo({ top: restoreScrollY, behavior: "instant" });
            });
          });
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function saveReturnState() {
    try {
      window.sessionStorage.setItem(
        "wrapped_return_state",
        JSON.stringify({
          category: activeCategory,
          expandedMap,
          scrollY: window.scrollY,
        })
      );
    } catch {
      // Ignore storage errors
    }
  }

  // Sync theme attributes to <html> whenever preferences change
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-palette", user.preferences.palette);
    root.setAttribute("data-mode", user.preferences.appearance);
  }, [user.preferences.palette, user.preferences.appearance]);

  // Keep activeCategory valid if user hides the currently selected category in Settings
  useEffect(() => {
    if (!user.preferences.visibleCategories.includes(activeCategory)) {
      setActiveCategory(visibleCategories[0]?.id ?? "movies");
    }
  }, [activeCategory, user.preferences.visibleCategories, visibleCategories]);

  async function refreshCurrentYear(yearToLoad = activeYear) {
    const res = await fetch(`/api/auth/me?year=${yearToLoad}`);
    if (res.ok) {
      const data = (await res.json()) as {
        user?: SafeUser;
        items?: WrappedItem[];
      };
      if (data.user) setUser(data.user);
      if (data.items) setItems(data.items);
    }
  }

  async function handleUpdateUser(updates: {
    displayName?: string;
    handle?: string;
    bio?: string | null;
    isPublic?: boolean;
    activeYear?: number;
    preferences?: Partial<UserPreferences>;
  }): Promise<string | null> {
    const res = await fetch("/api/user/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });

    const data = (await res.json()) as { user?: SafeUser; error?: string };
    if (!res.ok) {
      return data.error || "Could not save changes.";
    }
    if (data.user) setUser(data.user);
    return null;
  }

  // Load unread message count on mount
  useEffect(() => {
    fetch("/api/friends?mode=unread")
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { unreadCount?: number } | null) => {
        if (d && typeof d.unreadCount === "number") {
          setUnreadCount(d.unreadCount);
        }
      })
      .catch(() => {});
  }, []);

  // Quick keyboard shortcuts: "/" focuses search, ArrowLeft/ArrowRight switch categories
  useEffect(() => {
    const anyModalOpen =
      settingsOpen ||
      shareOpen ||
      statsOpen ||
      compareOpen ||
      surpriseOpen ||
      friendsOpen ||
      Boolean(addModalSection);

    function onKeyDown(e: KeyboardEvent) {
      if (anyModalOpen) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select" || target?.isContentEditable) {
        return;
      }

      if (e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (visibleCategories.length > 1 && (e.key === "ArrowRight" || e.key === "ArrowLeft")) {
        const idx = visibleCategories.findIndex((c) => c.id === activeCategory);
        const delta = e.key === "ArrowRight" ? 1 : -1;
        const next =
          visibleCategories[
            (idx + delta + visibleCategories.length) % visibleCategories.length
          ];
        if (next) {
          setActiveCategory(next.id);
          setExpandedMap({});
          setGenreFilter("all");
        }
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    settingsOpen,
    shareOpen,
    statsOpen,
    compareOpen,
    surpriseOpen,
    friendsOpen,
    addModalSection,
    visibleCategories,
    activeCategory,
  ]);

  async function handleSwitchYear(year: number) {
    setYearMenuOpen(false);
    setActiveYear(year);
    setExpandedMap({});
    setSearchQuery("");
    setGenreFilter("all");
    setFilterMode("all");
    await handleUpdateUser({ activeYear: year });
    await refreshCurrentYear(year);
  }

  async function handleAddYear(e: React.FormEvent) {
    e.preventDefault();
    const parsed = Number(newYearInput.trim());
    if (!Number.isInteger(parsed) || parsed < 1980 || parsed > 2100) return;

    const res = await fetch("/api/user/years", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ year: parsed }),
    });

    if (res.ok) {
      const data = (await res.json()) as { user?: SafeUser };
      if (data.user) {
        setUser(data.user);
        setActiveYear(parsed);
        setExpandedMap({});
        setNewYearInput("");
        setYearMenuOpen(false);
        await refreshCurrentYear(parsed);
      }
    }
  }

  async function handleReorderSection(
    sectionKey: SectionKey,
    orderedIds: string[]
  ) {
    const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
    setItems((prev) =>
      prev.map((item) => {
        if (
          item.category === activeCategory &&
          item.section === sectionKey &&
          orderMap.has(item.id)
        ) {
          return { ...item, sortOrder: orderMap.get(item.id) };
        }
        return item;
      })
    );

    await fetch("/api/items/reorder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        year: activeYear,
        category: activeCategory,
        section: sectionKey,
        orderedIds,
      }),
    });
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    onLoggedOut();
  }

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

  const categorySections = getSectionsForCategory(
    activeCategory,
    user.preferences.visibleSections,
    user.preferences.sectionOverrides,
    user.preferences.customSections
  );

  const categoryItems = useMemo(
    () => items.filter((i) => i.category === activeCategory),
    [items, activeCategory]
  );

  const availableGenres = useMemo(() => {
    const set = new Set<string>();
    for (const item of categoryItems) {
      for (const g of item.genres) {
        if (g.trim()) set.add(g.trim());
      }
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [categoryItems]);

  const isFiltered =
    searchQuery.trim().length > 0 ||
    genreFilter !== "all" ||
    filterMode !== "all" ||
    sortMode !== "rank";

  function filterAndSortItems(sectionItems: WrappedItem[]): WrappedItem[] {
    const q = searchQuery.trim().toLowerCase();
    let list = sectionItems.filter((item) => {
      if (filterMode === "top-picks" && !item.isTopPick) return false;
      if (filterMode === "rewatches" && !item.isRewatch) return false;
      if (genreFilter !== "all" && !item.genres.includes(genreFilter)) {
        return false;
      }
      if (q) {
        const hay = [
          item.title,
          item.creator ?? "",
          item.personalNote ?? "",
          item.genres.join(" "),
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    list = [...list];
    if (sortMode === "rank") {
      list.sort((a, b) => {
        const ao = a.sortOrder ?? 0;
        const bo = b.sortOrder ?? 0;
        if (ao !== bo) return ao - bo;
        return a.addedAt.localeCompare(b.addedAt);
      });
    } else if (sortMode === "rating") {
      list.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1));
    } else if (sortMode === "newest") {
      list.sort((a, b) => b.addedAt.localeCompare(a.addedAt));
    } else if (sortMode === "release") {
      list.sort((a, b) => Number(b.releaseYear || 0) - Number(a.releaseYear || 0));
    } else if (sortMode === "title") {
      list.sort((a, b) => a.title.localeCompare(b.title));
    }

    return list;
  }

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

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top Bar */}
      <header className="flex w-full items-center justify-between gap-3 px-5 pt-5 sm:px-10 sm:pt-7 lg:px-14">
        <div className="font-mono-label truncate text-[11px] tracking-[0.22em] text-[var(--text-secondary)] uppercase sm:text-xs">
          {user.displayName.toUpperCase()} · {activeYear} ARCHIVE
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Surprise Me Button */}
          <button
            type="button"
            onClick={() => setSurpriseOpen(true)}
            aria-label="Surprise me random pick"
            title="Surprise Me — Random Pick"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Dices className="h-3.5 w-3.5 text-[var(--accent)]" />
          </button>

          {/* Friends & Messages Button */}
          <button
            type="button"
            onClick={() => setFriendsOpen(true)}
            aria-label="Open friends and messages"
            title="Friends, Activity & Messages"
            className="relative inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] sm:px-3"
          >
            <Users className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span className="hidden lg:inline">Friends</span>
            {unreadCount > 0 && (
              <span
                className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold shadow"
                style={{
                  backgroundColor: "var(--accent)",
                  color: "var(--accent-contrast)",
                }}
              >
                {unreadCount}
              </span>
            )}
          </button>

          {/* Stats Button */}
          <button
            type="button"
            onClick={() => setStatsOpen(true)}
            aria-label="Open stats summary"
            title="Wrapped Stats & Story Card"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] sm:px-3"
          >
            <BarChart3 className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span className="hidden md:inline">Stats</span>
          </button>

          {/* Compare Years Button */}
          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            aria-label="Compare years"
            title="Compare Wrapped Years"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] sm:px-3"
          >
            <ArrowLeftRight className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span className="hidden md:inline">Compare</span>
          </button>

          {/* Year Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setYearMenuOpen((o) => !o)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)] sm:gap-2 sm:px-3"
            >
              <Calendar className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>{activeYear}</span>
            </button>

            {yearMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-30"
                  onClick={() => setYearMenuOpen(false)}
                />
                <div className="absolute right-0 z-40 mt-2 w-56 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 shadow-2xl">
                  <p className="font-mono-label px-2.5 py-1.5 text-[10px] tracking-[0.18em] text-[var(--text-muted)] uppercase">
                    SWITCH WRAPPED YEAR
                  </p>
                  <div className="max-h-48 space-y-1 overflow-y-auto">
                    {user.years.map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => void handleSwitchYear(yr)}
                        className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition ${
                          yr === activeYear
                            ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        <span>{yr} Wrapped</span>
                        {yr === activeYear && (
                          <span className="font-mono-label text-[10px] uppercase">
                            ACTIVE
                          </span>
                        )}
                      </button>
                    ))}
                  </div>

                  <form
                    onSubmit={handleAddYear}
                    className="mt-2 flex gap-1.5 border-t border-[var(--border-subtle)] pt-2"
                  >
                    <input
                      type="number"
                      min={1980}
                      max={2100}
                      value={newYearInput}
                      onChange={(e) => setNewYearInput(e.target.value)}
                      placeholder="Add year (e.g. 2025)"
                      className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                    />
                    <button
                      type="submit"
                      aria-label="Create year archive"
                      className="flex shrink-0 items-center justify-center rounded-md px-2.5 text-xs font-semibold"
                      style={{
                        backgroundColor: "var(--accent)",
                        color: "var(--accent-contrast)",
                      }}
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </div>
              </>
            )}
          </div>

          {/* Share Button */}
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            aria-label="Share wrapped"
            title={`Share ${activeYear} Wrapped`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] sm:px-3"
          >
            <Share2 className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span className="hidden sm:inline">Share</span>
          </button>

          {/* Settings Gear */}
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            aria-label="Open settings"
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <Settings className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative w-full px-5 pt-5 pb-10 sm:px-10 sm:pt-7 sm:pb-12 lg:px-14">
        <div className="border-t border-[var(--border-subtle)] pt-9 sm:pt-12">
          <div className="max-w-5xl">
            <h1 className="font-editorial text-[2.45rem] leading-[1.06] font-semibold tracking-[-0.02em] text-[var(--text-primary)] sm:text-[3.55rem] lg:text-[4.1rem]">
              Hi, I&apos;m {user.displayName} — Welcome to My
              <br />
              <span
                className="font-medium italic"
                style={{ color: "var(--accent)" }}
              >
                {activeYear} Wrapped
              </span>
            </h1>
            <p className="mt-4 max-w-2xl text-sm leading-[1.65] text-[var(--text-secondary)] sm:mt-5 sm:text-[16px]">
              A personal year in review across {enabledCategorySummary}—built to
              capture standout {activeYear} releases, older discoveries, and the
              biggest misses of the year.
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
                  setGenreFilter("all");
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

      {/* Active Category Header + Filters + Sections */}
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
                    setGenreFilter("all");
                  }
                }}
                title={
                  nextCategoryMeta ? `Next: ${nextCategoryMeta.label}` : undefined
                }
                className="group relative inline-flex cursor-pointer items-center gap-3 pb-1.5 outline-none transition-all duration-300 ease-out hover:scale-[1.06] focus:outline-none focus-visible:outline-none"
              >
                <span className="font-editorial text-[2.35rem] font-bold tracking-[-0.015em] text-[var(--text-primary)] transition-colors duration-300 group-hover:text-[var(--accent)] sm:text-[2.85rem]">
                  {activeCategoryMeta.label}
                </span>
                <LongArrow
                  direction="right"
                  className="h-5 w-9 text-[var(--text-muted)] transition-all duration-300 group-hover:translate-x-2 group-hover:text-[var(--accent)]"
                  strokeWidth={1.85}
                />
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

          {/* Search, Filter, Sort & Expand Bar */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-2.5 border-b border-[var(--border-subtle)] pb-4">
            <div className="flex flex-1 flex-wrap items-center gap-2">
              {categoryItems.length > 0 && (
                <>
                  <div className="relative min-w-[170px] flex-1 sm:max-w-[240px]">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
                    <input
                      ref={searchInputRef}
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder={`Filter ${activeCategoryMeta.label.toLowerCase()}... (/)`}
                      className="h-8 w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 pr-7 pl-8 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label="Clear filter"
                        className="absolute top-1/2 right-2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    )}
                  </div>

                  {availableGenres.length > 0 && (
                    <select
                      aria-label="Filter by genre"
                      value={genreFilter}
                      onChange={(e) => setGenreFilter(e.target.value)}
                      className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 px-2.5 text-xs text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                    >
                      <option value="all">All Genres</option>
                      {availableGenres.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  )}

                  <select
                    aria-label="Filter type"
                    value={filterMode}
                    onChange={(e) => setFilterMode(e.target.value as FilterMode)}
                    className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 px-2.5 text-xs text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    <option value="all">All Titles</option>
                    <option value="top-picks">Top Picks</option>
                    <option value="rewatches">Rewatches / Replays</option>
                  </select>

                  <select
                    aria-label="Sort titles"
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value as SortMode)}
                    className="h-8 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 px-2.5 text-xs text-[var(--text-secondary)] focus:border-[var(--accent)] focus:outline-none"
                  >
                    <option value="rank">Rank Order</option>
                    <option value="rating">Highest Rated</option>
                    <option value="newest">Newest Added</option>
                    <option value="release">Release Year</option>
                    <option value="title">Title A–Z</option>
                  </select>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={toggleAllSections}
              className="h-8 shrink-0 rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 px-4 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              {allExpanded ? "Collapse All" : "Expand All"}
            </button>
          </div>

          {/* Section List */}
          <div className="mt-7 space-y-5">
            {categorySections.map((sec) => {
              const rawSectionItems = items.filter(
                (item) =>
                  item.category === activeCategory && item.section === sec.key
              );
              const displayedItems = filterAndSortItems(rawSectionItems);
              return (
                <SectionBanner
                  key={sec.key}
                  section={sec}
                  year={activeYear}
                  category={activeCategory}
                  items={displayedItems}
                  expanded={Boolean(expandedMap[sec.key])}
                  canReorder={!isFiltered}
                  showRank={sortMode === "rank" || sortMode === "rating"}
                  onReorder={(orderedIds) =>
                    void handleReorderSection(sec.key, orderedIds)
                  }
                  onBeforeNavigate={saveReturnState}
                  onToggle={() =>
                    setExpandedMap((prev) => ({
                      ...prev,
                      [sec.key]: !prev[sec.key],
                    }))
                  }
                  onAddClick={(clickedSection) =>
                    setAddModalSection(clickedSection)
                  }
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
            {user.displayName}&apos;s {activeYear} Wrapped
          </span>
          <span>{visibleCategories.map((c) => c.label).join(" · ")}</span>
        </div>
      </footer>

      {/* Settings Drawer */}
      <SettingsDrawer
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        user={user}
        activeYear={activeYear}
        activeCategory={activeCategory}
        onUpdateUser={handleUpdateUser}
        onLogout={handleLogout}
        onDataImported={() => refreshCurrentYear(activeYear)}
      />

      {/* Share Modal */}
      <ShareModal
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        displayName={user.displayName}
        handle={user.handle}
        isPublic={user.isPublic}
        year={activeYear}
        onTogglePublic={async (next) => {
          await handleUpdateUser({ isPublic: next });
        }}
      />

      {/* Surprise Me Random Pick Modal */}
      <SurpriseMeModal
        open={surpriseOpen}
        onClose={() => setSurpriseOpen(false)}
        activeYear={activeYear}
        currentYearItems={items}
      />

      {/* Friends & Direct Messages Modal */}
      <FriendsModal
        open={friendsOpen}
        onClose={() => setFriendsOpen(false)}
        currentUserId={user.id}
        onUnreadChange={setUnreadCount}
      />

      {/* Stats & Story Card Modal */}
      <StatsModal
        open={statsOpen}
        onClose={() => setStatsOpen(false)}
        displayName={user.displayName}
        year={activeYear}
        palette={user.preferences.palette}
        items={items}
      />

      {/* Multi-Year Comparison Modal */}
      <CompareYearsModal
        open={compareOpen}
        onClose={() => setCompareOpen(false)}
        years={user.years}
        activeYear={activeYear}
      />

      {/* Add Title Search Modal */}
      <AddTitleModal
        open={Boolean(addModalSection)}
        onClose={() => setAddModalSection(null)}
        category={activeCategory}
        section={addModalSection}
        year={activeYear}
        allowRewatches={!user.preferences.noRewatchesRule}
        onItemAdded={(newItem) => {
          setItems((prev) => [...prev, newItem]);
          setExpandedMap((prev) => ({ ...prev, [newItem.section]: true }));
        }}
      />
    </div>
  );
}

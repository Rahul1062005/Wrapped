"use client";

import {
  Calendar,
  Plus,
  Settings,
  Sparkles,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import {
  CATEGORIES,
  type SectionMeta,
  getCategoryMeta,
  getSectionsForCategory,
} from "@/lib/catalog";
import type {
  CategoryId,
  SafeUser,
  UserPreferences,
  WrappedItem,
} from "@/lib/types";
import { LongArrow } from "./LongArrow";
import { SectionBanner } from "./SectionBanner";
import { SettingsDrawer } from "./SettingsDrawer";

interface WrappedDashboardProps {
  initialUser: SafeUser;
  initialItems: WrappedItem[];
  onLoggedOut: () => void;
}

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
  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>({
    "best-of-year": true,
  });
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [yearMenuOpen, setYearMenuOpen] = useState(false);
  const [newYearInput, setNewYearInput] = useState("");
  const [phase2NoticeSection, setPhase2NoticeSection] =
    useState<SectionMeta | null>(null);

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

  async function handleUpdateUser(updates: {
    displayName?: string;
    activeYear?: number;
    preferences?: Partial<UserPreferences>;
  }) {
    // Optimistic local state update
    setUser((prev) => ({
      ...prev,
      ...(updates.displayName ? { displayName: updates.displayName } : {}),
      ...(updates.activeYear ? { activeYear: updates.activeYear } : {}),
      preferences: updates.preferences
        ? { ...prev.preferences, ...updates.preferences }
        : prev.preferences,
    }));

    const res = await fetch("/api/user/preferences", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(updates),
    });

    if (res.ok) {
      const data = (await res.json()) as { user?: SafeUser };
      if (data.user) setUser(data.user);
    }
  }

  async function handleSwitchYear(year: number) {
    setYearMenuOpen(false);
    setActiveYear(year);
    await handleUpdateUser({ activeYear: year });

    const res = await fetch(`/api/auth/me?year=${year}`);
    if (res.ok) {
      const data = (await res.json()) as { items?: WrappedItem[] };
      if (data.items) setItems(data.items);
    }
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
        setNewYearInput("");
        setYearMenuOpen(false);
        const meRes = await fetch(`/api/auth/me?year=${parsed}`);
        if (meRes.ok) {
          const meData = (await meRes.json()) as { items?: WrappedItem[] };
          if (meData.items) setItems(meData.items);
        }
      }
    }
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
    user.preferences.visibleSections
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

  return (
    <div className="flex min-h-screen flex-col">
      {/* Top Bar */}
      <header className="flex w-full items-center justify-between gap-3 px-5 pt-5 sm:px-10 sm:pt-7 lg:px-14">
        <div className="font-mono-label truncate text-[11px] tracking-[0.22em] text-[var(--text-secondary)] uppercase sm:text-xs">
          {user.displayName.toUpperCase()} · {activeYear} ARCHIVE
        </div>

        <div className="flex items-center gap-2">
          {/* Year Switcher */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setYearMenuOpen((o) => !o)}
              className="inline-flex h-9 items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--border-strong)]"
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
                onClick={() => setActiveCategory(cat.id)}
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
          {/* Category Centered Heading (interactive Next-Category button) */}
          <div className="text-center">
            <p className="font-mono-label text-[11px] tracking-[0.26em] text-[var(--accent)] uppercase">
              CATEGORY
            </p>
            <div className="mt-2 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  if (nextCategoryMeta) setActiveCategory(nextCategoryMeta.id);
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

          {/* Expand All Control */}
          <div className="mt-5 flex justify-end border-b border-[var(--border-subtle)] pb-4">
            <button
              type="button"
              onClick={toggleAllSections}
              className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 px-4 py-1.5 text-[13px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
            >
              {allExpanded ? "Collapse All" : "Expand All"}
            </button>
          </div>

          {/* Section List */}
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
                  year={activeYear}
                  category={activeCategory}
                  items={sectionItems}
                  expanded={Boolean(expandedMap[sec.key])}
                  onToggle={() =>
                    setExpandedMap((prev) => ({
                      ...prev,
                      [sec.key]: !prev[sec.key],
                    }))
                  }
                  onAddClick={(clickedSection) =>
                    setPhase2NoticeSection(clickedSection)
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
          <span>
            {visibleCategories.map((c) => c.label).join(" · ")}
          </span>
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
      />

      {/* Phase 2 Placeholder Modal for + Tile */}
      {phase2NoticeSection && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-xs"
            onClick={() => setPhase2NoticeSection(null)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-2 text-[var(--accent)]">
                <Sparkles className="h-4 w-4" />
                <span className="font-mono-label text-[10px] tracking-[0.2em] uppercase">
                  NEXT UP · PHASE 2
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPhase2NoticeSection(null)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <h3 className="font-display-wide mt-3 text-lg font-bold text-[var(--text-primary)]">
              Add to {phase2NoticeSection.getTitle(activeYear)}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)] sm:text-sm">
              Your empty <span className="text-[var(--text-primary)]">+</span>{" "}
              tile in{" "}
              <span className="text-[var(--text-primary)]">
                {activeCategoryMeta.label}
              </span>{" "}
              is ready! In{" "}
              <span className="font-semibold text-[var(--accent)]">Phase 2</span>
              , clicking this tile will open live API search (TMDB for Movies,
              Series &amp; K-Dramas; Jikan/AniList for Anime; RAWG for Games) to
              fetch posters, actor photos, synopses, and YouTube trailers
              automatically.
            </p>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setPhase2NoticeSection(null)}
                className="rounded-lg px-4 py-2 text-xs font-semibold"
                style={{
                  backgroundColor: "var(--accent)",
                  color: "var(--accent-contrast)",
                }}
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

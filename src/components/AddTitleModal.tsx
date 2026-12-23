"use client";

import { Film, Loader2, Plus, Repeat, Search, X } from "lucide-react";
import { useEffect, useState } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { type SectionMeta, getCategoryMeta } from "@/lib/catalog";
import type {
  CategoryId,
  MediaDetailsPayload,
  MediaSearchResult,
  WrappedItem,
} from "@/lib/types";

interface AddTitleModalProps {
  open: boolean;
  onClose: () => void;
  category: CategoryId;
  section: SectionMeta | null;
  year: number;
  allowRewatches: boolean;
  onItemAdded: (item: WrappedItem) => void;
}

export function AddTitleModal({
  open,
  onClose,
  category,
  section,
  year,
  allowRewatches,
  onItemAdded,
}: AddTitleModalProps) {
  const [mode, setMode] = useState<"search" | "manual">("search");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<MediaSearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [isRewatch, setIsRewatch] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Manual entry fields
  const [manualTitle, setManualTitle] = useState("");
  const [manualYear, setManualYear] = useState(String(year));
  const [manualGenres, setManualGenres] = useState("");
  const [manualCreator, setManualCreator] = useState("");
  const [manualPoster, setManualPoster] = useState("");
  const [manualTrailer, setManualTrailer] = useState("");
  const [manualSynopsis, setManualSynopsis] = useState("");

  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setQuery("");
    setResults([]);
    setError(null);
    setSavingId(null);
    setMode("search");
    setIsRewatch(false);
    setManualTitle("");
    setManualYear(String(year));
    setManualGenres("");
    setManualCreator("");
    setManualPoster("");
    setManualTrailer("");
    setManualSynopsis("");
  }, [open, year, category, section?.key]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || mode !== "search") return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setSearching(true);
      setError(null);
      try {
        const res = await fetch(
          `/api/media/search?category=${encodeURIComponent(
            category
          )}&q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error("Search failed");
        const data = (await res.json()) as { results?: MediaSearchResult[] };
        setResults(data.results ?? []);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError("Could not reach search API. Try again or add manually.");
        }
      } finally {
        setSearching(false);
      }
    }, 360);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, mode, query, category]);

  if (!open || !section) return null;

  const catMeta = getCategoryMeta(category);

  async function handleSelectResult(result: MediaSearchResult) {
    if (!section) return;
    const key = `${result.source}:${result.externalId}`;
    setSavingId(key);
    setError(null);

    try {
      let details: MediaDetailsPayload | null = null;
      const detRes = await fetch(
        `/api/media/details?category=${encodeURIComponent(
          category
        )}&source=${encodeURIComponent(
          result.source
        )}&externalId=${encodeURIComponent(result.externalId)}`
      );
      if (detRes.ok) {
        const detJson = (await detRes.json()) as {
          details?: MediaDetailsPayload;
        };
        details = detJson.details ?? null;
      }

      const payload = details
        ? {
            ...details,
            posterUrl: details.posterUrl || result.posterUrl,
            year,
            category,
            section: section.key,
            isRewatch: allowRewatches ? isRewatch : false,
          }
        : {
            externalId: result.externalId,
            source: result.source,
            title: result.title,
            releaseYear: result.releaseYear,
            genres: result.genres ?? [],
            synopsis: "No synopsis available.",
            posterUrl: result.posterUrl,
            cast: [],
            year,
            category,
            section: section.key,
            isRewatch: allowRewatches ? isRewatch : false,
          };

      const saveRes = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const saveJson = (await saveRes.json()) as {
        item?: WrappedItem;
        error?: string;
      };
      if (!saveRes.ok || !saveJson.item) {
        setError(saveJson.error || "Could not add title.");
        setSavingId(null);
        return;
      }

      onItemAdded(saveJson.item);
      onClose();
    } catch {
      setError("Failed to add title. Please try again.");
      setSavingId(null);
    }
  }

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!section || !manualTitle.trim()) return;
    setSavingId("manual");
    setError(null);

    try {
      const genres = manualGenres
        .split(",")
        .map((g) => g.trim())
        .filter(Boolean);

      const res = await fetch("/api/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          year,
          category,
          section: section.key,
          source: "manual",
          title: manualTitle.trim(),
          releaseYear: manualYear.trim() || String(year),
          creator: manualCreator.trim() || undefined,
          genres,
          posterUrl: manualPoster.trim() || null,
          trailerUrl: manualTrailer.trim() || null,
          synopsis: manualSynopsis.trim() || "No synopsis available.",
          cast: manualCreator.trim()
            ? [{ name: manualCreator.trim(), role: "Creator" }]
            : [],
          isRewatch: allowRewatches ? isRewatch : false,
        }),
      });

      const data = (await res.json()) as { item?: WrappedItem; error?: string };
      if (!res.ok || !data.item) {
        setError(data.error || "Could not add title.");
        setSavingId(null);
        return;
      }

      onItemAdded(data.item);
      onClose();
    } catch {
      setError("Failed to save custom title.");
      setSavingId(null);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <div
        className="fixed inset-0 touch-none bg-black/70 backdrop-blur-xs"
        onClick={onClose}
        onWheel={(e) => e.preventDefault()}
        onTouchMove={(e) => e.preventDefault()}
      />

      <div className="relative z-10 flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-2xl">
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-4 sm:px-6">
          <div>
            <p className="font-mono-label text-[10px] tracking-[0.2em] text-[var(--accent)] uppercase">
              {catMeta.label} · {section.getTitle(year)}
            </p>
            <h2 className="font-display-wide mt-1 text-base font-bold text-[var(--text-primary)] sm:text-lg">
              Add a {catMeta.singular}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode & Optional Rewatch Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border-subtle)] bg-[var(--bg-primary)]/50 px-5 py-3 sm:px-6">
          <div className="inline-flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-0.5">
            <button
              type="button"
              onClick={() => setMode("search")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                mode === "search"
                  ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Search API
            </button>
            <button
              type="button"
              onClick={() => setMode("manual")}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition ${
                mode === "manual"
                  ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Add Manually
            </button>
          </div>

          {allowRewatches && (
            <button
              type="button"
              onClick={() => setIsRewatch((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-medium transition ${
                isRewatch
                  ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-primary)] text-[var(--text-secondary)]"
              }`}
            >
              <Repeat className="h-3.5 w-3.5" />
              {category === "games" ? "Mark as Replay" : "Mark as Rewatch"}
            </button>
          )}
        </div>

        {/* Body */}
        <div className="no-scrollbar flex-1 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
          {error && (
            <div className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
              {error}
            </div>
          )}

          {mode === "search" ? (
            <div className="space-y-4">
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={`Search ${catMeta.label.toLowerCase()} by title...`}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] py-3 pr-10 pl-10 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                {searching && (
                  <Loader2 className="absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 animate-spin text-[var(--accent)]" />
                )}
              </div>

              {!query.trim() && (
                <div className="rounded-xl border border-dashed border-[var(--border-subtle)] px-4 py-10 text-center">
                  <Film className="mx-auto h-7 w-7 text-[var(--text-muted)]" />
                  <p className="mt-2.5 text-sm font-medium text-[var(--text-primary)]">
                    Type a title to search live
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Posters, cast &amp; actor photos, synopsis, and trailers are
                    fetched automatically.
                  </p>
                </div>
              )}

              {query.trim().length >= 2 && !searching && results.length === 0 && (
                <div className="rounded-xl border border-dashed border-[var(--border-subtle)] px-4 py-8 text-center">
                  <p className="text-sm text-[var(--text-secondary)]">
                    No matches found for &ldquo;{query}&rdquo;.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setManualTitle(query.trim());
                      setMode("manual");
                    }}
                    className="mt-3 text-xs font-semibold text-[var(--accent)] hover:underline"
                  >
                    Add &ldquo;{query.trim()}&rdquo; manually instead →
                  </button>
                </div>
              )}

              {results.length > 0 && (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {results.map((item) => {
                    const key = `${item.source}:${item.externalId}`;
                    const isSaving = savingId === key;
                    return (
                      <button
                        key={key}
                        type="button"
                        disabled={savingId !== null}
                        onClick={() => void handleSelectResult(item)}
                        className="group flex items-center gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/80 p-2.5 text-left transition hover:border-[var(--accent)] hover:bg-[var(--bg-hover)] disabled:opacity-60"
                      >
                        <div className="h-20 w-14 shrink-0 overflow-hidden rounded-md border border-[var(--border-subtle)] bg-[var(--bg-card)]">
                          {item.posterUrl ? (
                            <img
                              src={item.posterUrl}
                              alt={item.title}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <div className="flex h-full items-center justify-center text-[10px] text-[var(--text-muted)]">
                              No Art
                            </div>
                          )}
                        </div>

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)]">
                            {item.title}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-[var(--text-secondary)]">
                            {item.releaseYear}
                            {item.subtitle ? ` · ${item.subtitle}` : ""}
                          </p>
                          <span className="font-mono-label mt-2 inline-block rounded border border-[var(--border-subtle)] px-1.5 py-0.5 text-[9px] tracking-[0.14em] text-[var(--text-muted)] uppercase">
                            {item.source}
                          </span>
                        </div>

                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-secondary)] group-hover:border-[var(--accent)] group-hover:text-[var(--accent)]">
                          {isSaving ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Plus className="h-3.5 w-3.5" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={handleManualSubmit} className="space-y-3.5">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="font-mono-label mb-1 block text-[10px] tracking-[0.16em] text-[var(--text-secondary)] uppercase">
                    Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={manualTitle}
                    onChange={(e) => setManualTitle(e.target.value)}
                    placeholder="Enter title"
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-mono-label mb-1 block text-[10px] tracking-[0.16em] text-[var(--text-secondary)] uppercase">
                    Release Year
                  </label>
                  <input
                    type="text"
                    value={manualYear}
                    onChange={(e) => setManualYear(e.target.value)}
                    placeholder="2026"
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-mono-label mb-1 block text-[10px] tracking-[0.16em] text-[var(--text-secondary)] uppercase">
                    Genres (comma separated)
                  </label>
                  <input
                    type="text"
                    value={manualGenres}
                    onChange={(e) => setManualGenres(e.target.value)}
                    placeholder="Action, Thriller"
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-mono-label mb-1 block text-[10px] tracking-[0.16em] text-[var(--text-secondary)] uppercase">
                    Director / Studio / Dev
                  </label>
                  <input
                    type="text"
                    value={manualCreator}
                    onChange={(e) => setManualCreator(e.target.value)}
                    placeholder="Creator name"
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-mono-label mb-1 block text-[10px] tracking-[0.16em] text-[var(--text-secondary)] uppercase">
                    Poster Image URL
                  </label>
                  <input
                    type="url"
                    value={manualPoster}
                    onChange={(e) => setManualPoster(e.target.value)}
                    placeholder="https://..."
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-mono-label mb-1 block text-[10px] tracking-[0.16em] text-[var(--text-secondary)] uppercase">
                    YouTube Trailer URL
                  </label>
                  <input
                    type="url"
                    value={manualTrailer}
                    onChange={(e) => setManualTrailer(e.target.value)}
                    placeholder="https://youtube.com/watch?v=..."
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-mono-label mb-1 block text-[10px] tracking-[0.16em] text-[var(--text-secondary)] uppercase">
                  Synopsis
                </label>
                <textarea
                  rows={3}
                  value={manualSynopsis}
                  onChange={(e) => setManualSynopsis(e.target.value)}
                  placeholder="Short overview..."
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={savingId !== null}
                  className="inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition hover:opacity-95 disabled:opacity-60"
                  style={{
                    backgroundColor: "var(--accent)",
                    color: "var(--accent-contrast)",
                  }}
                >
                  {savingId === "manual" && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Add to {section.getTitle(year)}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}

"use client";

import {
  ArrowLeft,
  Calendar,
  Check,
  Crown,
  ExternalLink,
  FolderInput,
  Globe,
  Link2,
  NotebookPen,
  Play,
  Repeat,
  Sparkles,
  Star,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { getAllSections, getCategoryMeta } from "@/lib/catalog";
import type { SafeUser, SectionKey, WrappedItem } from "@/lib/types";

interface TitleDetailClientProps {
  user: SafeUser;
  initialItem: WrappedItem;
  relatedItems: WrappedItem[];
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function TitleDetailClient({
  user,
  initialItem,
  relatedItems,
}: TitleDetailClientProps) {
  const router = useRouter();
  const [item, setItem] = useState<WrappedItem>(initialItem);
  const [theaterOpen, setTheaterOpen] = useState(false);
  const [editingTrailer, setEditingTrailer] = useState(false);
  const [trailerInput, setTrailerInput] = useState(initialItem.trailerUrl ?? "");
  const [savingTrailer, setSavingTrailer] = useState(false);
  const [noteInput, setNoteInput] = useState(initialItem.personalNote ?? "");
  const [memoryInput, setMemoryInput] = useState(initialItem.memoryTag ?? "");
  const [savingNote, setSavingNote] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);
  const [updatingMeta, setUpdatingMeta] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  useBodyScrollLock(theaterOpen);

  // Sync user's saved theme palette & light/dark mode
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-palette", user.preferences.palette);
    root.setAttribute("data-mode", user.preferences.appearance);
  }, [user.preferences.palette, user.preferences.appearance]);

  useEffect(() => {
    if (!theaterOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setTheaterOpen(false);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [theaterOpen]);

  const catMeta = getCategoryMeta(item.category);
  const allSections = getAllSections(
    user.preferences.sectionOverrides,
    user.preferences.customSections
  );
  const availableSections = allSections.filter(
    (s) => !s.categories || s.categories.includes(item.category)
  );
  const sectionMeta = allSections.find((s) => s.key === item.section);
  const sectionTitle = sectionMeta ? sectionMeta.getTitle(item.year) : item.section;
  const rewatchLabel = item.category === "games" ? "Replay" : "Rewatch";
  const allowRewatchToggle =
    !user.preferences.noRewatchesRule || Boolean(item.isRewatch);
  const noteDirty = noteInput.trim() !== (item.personalNote ?? "").trim();

  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `${item.title} ${item.releaseYear !== "—" ? item.releaseYear : ""} official trailer`
  )}`;
  const externalTrailerLink = item.trailerUrl || youtubeSearchUrl;

  async function patchItem(
    payload: Record<string, unknown>,
    fallbackError: string
  ): Promise<WrappedItem | null> {
    setActionError(null);
    try {
      const res = await fetch(`/api/items/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        item?: WrappedItem;
        error?: string;
      };
      if (!res.ok || !data.item) {
        setActionError(data.error || fallbackError);
        return null;
      }
      setItem(data.item);
      router.refresh();
      return data.item;
    } catch {
      setActionError(fallbackError);
      return null;
    }
  }

  async function handleSaveTrailer(e: React.FormEvent) {
    e.preventDefault();
    setSavingTrailer(true);
    try {
      const updated = await patchItem(
        { trailerUrl: trailerInput.trim() || null },
        "Could not save trailer link."
      );
      if (updated) {
        setTrailerInput(updated.trailerUrl ?? "");
        setEditingTrailer(false);
      }
    } finally {
      setSavingTrailer(false);
    }
  }

  async function handleSectionChange(nextSection: SectionKey) {
    if (nextSection === item.section) return;
    setUpdatingMeta(true);
    try {
      const updated = await patchItem(
        { section: nextSection },
        "Could not move title to that section."
      );
      if (updated) {
        router.refresh();
      }
    } finally {
      setUpdatingMeta(false);
    }
  }

  async function handleToggleRewatch() {
    setUpdatingMeta(true);
    try {
      await patchItem(
        { isRewatch: !item.isRewatch },
        `Could not update ${rewatchLabel.toLowerCase()} tag.`
      );
    } finally {
      setUpdatingMeta(false);
    }
  }

  async function handleRatingChange(nextRating: number | null) {
    setUpdatingMeta(true);
    try {
      await patchItem({ rating: nextRating }, "Could not save rating.");
    } finally {
      setUpdatingMeta(false);
    }
  }

  async function handleToggleTopPick() {
    setUpdatingMeta(true);
    try {
      await patchItem(
        { isTopPick: !item.isTopPick },
        "Could not update Pick of the Year."
      );
    } finally {
      setUpdatingMeta(false);
    }
  }

  async function handleSaveMemory(value: string) {
    setMemoryInput(value);
    setUpdatingMeta(true);
    try {
      await patchItem({ memoryTag: value }, "Could not save memory tag.");
    } finally {
      setUpdatingMeta(false);
    }
  }

  async function handleSaveNote(e: React.FormEvent) {
    e.preventDefault();
    setSavingNote(true);
    setNoteSaved(false);
    try {
      const updated = await patchItem(
        { personalNote: noteInput.trim() },
        "Could not save your personal note."
      );
      if (updated) {
        setNoteInput(updated.personalNote ?? "");
        setNoteSaved(true);
        setTimeout(() => setNoteSaved(false), 2000);
      }
    } finally {
      setSavingNote(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    const res = await fetch(`/api/items/${item.id}`, { method: "DELETE" });
      if (res.ok) {
        router.push(`/?category=${item.category}&section=${item.section}`);
        router.refresh();
      } else {
      setDeleting(false);
    }
  }

  return (
    <div className="min-h-screen pb-16">
      {/* Top Navigation Bar */}
      <header className="flex w-full items-center justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-4 sm:px-10 lg:px-14">
        <Link
          href={`/?category=${item.category}&section=${item.section}`}
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/85 px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to {catMeta.label}
        </Link>

        <div className="flex items-center gap-3">
          <span className="hidden text-xs text-[var(--text-muted)] sm:inline">
            {user.displayName}&apos;s {item.year} Wrapped
          </span>
          <button
            type="button"
            disabled={deleting}
            onClick={() => void handleDelete()}
            title="Remove from Wrapped"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/85 px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:border-rose-500/40 hover:text-rose-400 disabled:opacity-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {deleting ? "Removing..." : "Remove"}
            </span>
          </button>
        </div>
      </header>

      {/* Main Detail Content */}
      <main className="mx-auto w-full max-w-6xl px-5 pt-8 sm:px-10 sm:pt-12">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left Poster Column */}
          <div className="lg:col-span-4">
            <div
              className={`sticky top-8 overflow-hidden rounded-xl border bg-[var(--bg-card)] shadow-2xl ${
                item.isTopPick
                  ? "border-amber-400 shadow-[0_0_28px_rgba(251,191,36,0.28)] ring-1 ring-amber-400/50"
                  : "border-[var(--border-subtle)]"
              }`}
            >
              <div className="relative aspect-[2/3] w-full">
                {item.posterUrl ? (
                  <img
                    src={item.posterUrl}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center p-6 text-center font-editorial text-2xl text-[var(--text-muted)]">
                    {item.title}
                  </div>
                )}

                {item.isTopPick && (
                  <span
                    title={`Pick of ${item.year}`}
                    className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-lg border border-amber-200/80 bg-amber-400 px-2.5 py-1 text-[11px] font-extrabold tracking-[0.06em] text-black uppercase shadow-[0_0_18px_rgba(251,191,36,0.7)]"
                  >
                    <Crown className="h-4 w-4 fill-black" />
                    Pick of {item.year}
                  </span>
                )}

                {typeof item.rating === "number" && (
                  <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-lg bg-black/80 px-2.5 py-1 text-xs font-bold text-amber-300 backdrop-blur-xs">
                    <Star className="h-3.5 w-3.5 fill-amber-300" />
                    {item.rating % 1 === 0 ? item.rating.toFixed(0) : item.rating.toFixed(1)}/10
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Right Info Column */}
          <div className="space-y-7 lg:col-span-8">
            {/* Breadcrumb Pills + Title + Metadata */}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="font-mono-label rounded border px-2.5 py-1 text-[10px] font-semibold tracking-[0.18em] uppercase"
                  style={{
                    color: "var(--accent)",
                    borderColor: "var(--accent-soft)",
                    backgroundColor: "var(--accent-soft)",
                  }}
                >
                  {catMeta.label}
                </span>
                <span className="rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]">
                  {sectionTitle}
                </span>
                {item.isRewatch && (
                  <span className="font-mono-label rounded border border-[var(--border-strong)] px-2.5 py-1 text-[10px] tracking-[0.14em] text-[var(--text-primary)] uppercase">
                    {item.category === "games" ? "Replay" : "Rewatch"}
                  </span>
                )}
              </div>

              <h1 className="font-display-wide mt-4 text-3xl leading-[1.08] font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl lg:text-[2.8rem]">
                {item.title}
              </h1>

              {/* Metadata line */}
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-[var(--text-secondary)] sm:text-sm">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                  {item.releaseYear}
                </span>

                {(item.language || item.subgenre) && (
                  <span className="inline-flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    {[item.language, item.subgenre].filter(Boolean).join(" · ")}
                  </span>
                )}

                {item.creator && (
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5 text-[var(--text-muted)]" />
                    {item.creator}
                  </span>
                )}
              </div>

              {/* Genre chips */}
              {item.genres.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {item.genres.map((genre) => (
                    <span
                      key={genre}
                      className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 px-2.5 py-1 text-[11px] font-medium text-[var(--text-secondary)]"
                    >
                      {genre}
                    </span>
                  ))}
                </div>
              )}

              {/* Quick Organization Controls */}
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <label className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/85 px-3 py-1.5 text-xs text-[var(--text-secondary)] transition focus-within:border-[var(--accent)]">
                  <FolderInput className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <span className="font-mono-label text-[10px] tracking-[0.14em] uppercase">
                    Section
                  </span>
                  <select
                    aria-label="Move to section"
                    value={item.section}
                    disabled={updatingMeta}
                    onChange={(e) =>
                      void handleSectionChange(e.target.value as SectionKey)
                    }
                    className="cursor-pointer bg-transparent pr-1 text-xs font-medium text-[var(--text-primary)] focus:outline-none disabled:opacity-50"
                  >
                    {availableSections.map((sec) => (
                      <option
                        key={sec.key}
                        value={sec.key}
                        className="bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                      >
                        {sec.getTitle(item.year)}
                      </option>
                    ))}
                  </select>
                </label>

                {allowRewatchToggle && (
                  <button
                    type="button"
                    disabled={updatingMeta}
                    onClick={() => void handleToggleRewatch()}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition disabled:opacity-50 ${
                      item.isRewatch
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/85 text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Repeat className="h-3.5 w-3.5" />
                    {item.isRewatch
                      ? `${rewatchLabel} (On)`
                      : `Mark as ${rewatchLabel}`}
                  </button>
                )}

                <button
                  type="button"
                  disabled={updatingMeta}
                  onClick={() => void handleToggleTopPick()}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition disabled:opacity-50 ${
                    item.isTopPick
                      ? "border-amber-400/70 bg-amber-400/15 text-amber-300"
                      : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/85 text-[var(--text-secondary)] hover:border-amber-400/50 hover:text-amber-300"
                  }`}
                >
                  <Crown
                    className={`h-3.5 w-3.5 ${item.isTopPick ? "fill-amber-300" : ""}`}
                  />
                  {item.isTopPick ? `Pick of ${item.year}` : `Crown as Pick`}
                </button>
              </div>

              {/* Personal Rating Bar (1-10) */}
              <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                <span className="font-mono-label mr-1 inline-flex items-center gap-1 text-[10px] tracking-[0.14em] text-[var(--text-muted)] uppercase">
                  <Star className="h-3 w-3 text-amber-300" />
                  Rating
                </span>
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((score) => {
                  const active = item.rating === score;
                  return (
                    <button
                      key={score}
                      type="button"
                      disabled={updatingMeta}
                      onClick={() =>
                        void handleRatingChange(active ? null : score)
                      }
                      className={`flex h-7 w-7 items-center justify-center rounded-md border text-[11px] font-semibold transition disabled:opacity-50 ${
                        active
                          ? "border-amber-400 bg-amber-400 text-black"
                          : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 text-[var(--text-secondary)] hover:border-amber-400/60 hover:text-amber-300"
                      }`}
                    >
                      {score}
                    </button>
                  );
                })}
                {typeof item.rating === "number" && (
                  <button
                    type="button"
                    disabled={updatingMeta}
                    onClick={() => void handleRatingChange(null)}
                    className="ml-1 text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    Clear
                  </button>
                )}
              </div>

              {/* Watched With / Memory Tag */}
              <div className="mt-4 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono-label inline-flex items-center gap-1 text-[10px] tracking-[0.14em] text-[var(--text-muted)] uppercase">
                    <Sparkles className="h-3 w-3 text-[var(--accent)]" />
                    Memory
                  </span>
                  <input
                    type="text"
                    value={memoryInput}
                    maxLength={80}
                    onChange={(e) => setMemoryInput(e.target.value)}
                    onBlur={() => {
                      if (memoryInput.trim() !== (item.memoryTag ?? "")) {
                        void handleSaveMemory(memoryInput.trim());
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.currentTarget.blur();
                      }
                    }}
                    placeholder="e.g. In theatres with friends, Solo midnight watch..."
                    className="min-w-[210px] flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3 py-1.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    "In theatres with friends",
                    "Solo midnight watch",
                    "With family",
                    "Weekend binge",
                  ].map((preset) => {
                    const active = item.memoryTag === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => void handleSaveMemory(active ? "" : preset)}
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-medium transition ${
                          active
                            ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                            : "border-[var(--border-subtle)] text-[var(--text-muted)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
              </div>

              {actionError && (
                <p className="mt-3 text-xs text-rose-400">{actionError}</p>
              )}
            </div>

            {/* Synopsis */}
            <div className="border-t border-[var(--border-subtle)] pt-6">
              <p className="font-mono-label text-[10px] tracking-[0.22em] text-[var(--text-muted)] uppercase">
                SYNOPSIS &amp; OVERVIEW
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[var(--text-primary)]/90 sm:text-[15px]">
                {item.synopsis}
              </p>
            </div>

            {/* Personal Note */}
            <div className="border-t border-[var(--border-subtle)] pt-6">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[var(--text-muted)]">
                  <NotebookPen className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <p className="font-mono-label text-[10px] tracking-[0.22em] uppercase">
                    PERSONAL NOTE
                  </p>
                </div>
                {noteSaved && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-400">
                    <Check className="h-3 w-3" />
                    Saved
                  </span>
                )}
              </div>

              <form onSubmit={handleSaveNote} className="mt-3 space-y-2.5">
                <textarea
                  value={noteInput}
                  onChange={(e) => {
                    setNoteInput(e.target.value);
                    if (noteSaved) setNoteSaved(false);
                  }}
                  rows={3}
                  placeholder={`Write a quick thought, favorite moment, or memory about ${item.title}...`}
                  className="w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3.5 py-2.5 text-sm leading-relaxed text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                {(noteDirty || savingNote) && (
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={savingNote}
                      onClick={() => setNoteInput(item.personalNote ?? "")}
                      className="rounded-lg border border-[var(--border-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)] disabled:opacity-50"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingNote}
                      className="rounded-lg px-3.5 py-1.5 text-xs font-semibold transition disabled:opacity-50"
                      style={{
                        backgroundColor: "var(--accent)",
                        color: "var(--accent-contrast)",
                      }}
                    >
                      {savingNote ? "Saving..." : "Save Note"}
                    </button>
                  </div>
                )}
              </form>
            </div>

            {/* Cast & Credits with Actor Photos */}
            {item.cast.length > 0 && (
              <div className="border-t border-[var(--border-subtle)] pt-6">
                <div className="flex items-center gap-2 text-[var(--text-muted)]">
                  <Users className="h-3.5 w-3.5 text-[var(--accent)]" />
                  <p className="font-mono-label text-[10px] tracking-[0.22em] uppercase">
                    CAST &amp; CREDITS
                  </p>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {item.cast.map((member, idx) => (
                    <div
                      key={`${member.name}-${idx}`}
                      className="flex items-center gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 p-3"
                    >
                      {member.imageUrl ? (
                        <img
                          src={member.imageUrl}
                          alt={member.name}
                          className="h-11 w-11 shrink-0 rounded-lg border border-[var(--border-subtle)] object-cover"
                        />
                      ) : (
                        <div
                          className="font-mono-label flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-[var(--border-subtle)] text-xs font-semibold"
                          style={{
                            backgroundColor: "var(--accent-soft)",
                            color: "var(--accent)",
                          }}
                        >
                          {getInitials(member.name)}
                        </div>
                      )}

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--text-primary)]">
                          {member.name}
                        </p>
                        <p className="truncate text-xs text-[var(--text-secondary)]">
                          {member.role}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Trailer Window */}
            <div className="border-t border-[var(--border-subtle)] pt-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono-label text-[10px] tracking-[0.22em] text-[var(--text-muted)] uppercase">
                    TRAILER WINDOW
                  </p>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    {item.trailerYoutubeId
                      ? "Click play to watch the trailer in a theater dialog."
                      : "Open YouTube or paste a trailer link to play inline."}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingTrailer((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                  >
                    <Link2 className="h-3.5 w-3.5" />
                    {item.trailerYoutubeId ? "Change Link" : "Set Trailer"}
                  </button>

                  <a
                    href={externalTrailerLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                  >
                    Open on YouTube
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </div>

              {editingTrailer && (
                <form
                  onSubmit={handleSaveTrailer}
                  className="mt-4 flex flex-col gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 sm:flex-row"
                >
                  <input
                    type="text"
                    value={trailerInput}
                    onChange={(e) => setTrailerInput(e.target.value)}
                    placeholder="Paste YouTube URL (e.g. https://youtube.com/watch?v=...)"
                    className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={savingTrailer}
                    className="rounded-lg px-4 py-2 text-xs font-semibold"
                    style={{
                      backgroundColor: "var(--accent)",
                      color: "var(--accent-contrast)",
                    }}
                  >
                    {savingTrailer ? "Saving..." : "Save Trailer"}
                  </button>
                </form>
              )}

              {item.trailerYoutubeId ? (
                <button
                  type="button"
                  onClick={() => setTheaterOpen(true)}
                  className="group relative mt-4 aspect-video w-full max-w-2xl overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-black text-left shadow-xl transition hover:border-[var(--accent)]"
                >
                  <img
                    src={`https://i.ytimg.com/vi/${item.trailerYoutubeId}/hqdefault.jpg`}
                    alt={`${item.title} Trailer`}
                    className="h-full w-full object-cover opacity-85 transition duration-300 group-hover:scale-105 group-hover:opacity-100"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2">
                    <span className="flex h-14 w-20 items-center justify-center rounded-2xl bg-[#ff0000] text-white shadow-2xl transition group-hover:scale-110">
                      <Play className="h-7 w-7 fill-white" />
                    </span>
                    <span className="text-xs font-medium text-white drop-shadow">
                      Watch Trailer
                    </span>
                  </div>

                  <div className="absolute inset-x-0 bottom-0 flex items-center justify-between px-4 py-3 text-xs text-white/90">
                    <span className="truncate font-medium">
                      {item.title} · Trailer
                    </span>
                    <span className="text-[11px] text-white/65">YouTube</span>
                  </div>
                </button>
              ) : (
                <a
                  href={youtubeSearchUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-4 flex items-center justify-between rounded-xl border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/60 px-5 py-6 text-sm text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
                >
                  <span>
                    Search &ldquo;{item.title} Official Trailer&rdquo; on YouTube
                  </span>
                  <ExternalLink className="h-4 w-4 text-[var(--accent)]" />
                </a>
              )}
            </div>
          </div>
        </div>

        {/* More in Section Row */}
        {relatedItems.length > 0 && (
          <section className="mt-16 border-t border-[var(--border-subtle)] pt-10">
            <div className="flex items-center justify-between gap-4">
              <h2 className="font-editorial text-2xl font-bold text-[var(--text-primary)] sm:text-3xl">
                More in {sectionTitle}
              </h2>
              <Link
                href={`/?category=${item.category}&section=${item.section}`}
                className="font-mono-label text-[11px] tracking-[0.18em] text-[var(--accent)] uppercase hover:underline"
              >
                VIEW ALL
              </Link>
            </div>

            <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {relatedItems.slice(0, 5).map((rel) => (
                <Link
                  key={rel.id}
                  href={`/title/${rel.id}`}
                  className="group flex flex-col"
                >
                  <div className="aspect-[2/3] w-full overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] transition group-hover:border-[var(--accent)]">
                    {rel.posterUrl ? (
                      <img
                        src={rel.posterUrl}
                        alt={rel.title}
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center p-4 text-center text-xs text-[var(--text-muted)]">
                        {rel.title}
                      </div>
                    )}
                  </div>
                  <p className="mt-2 truncate text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] sm:text-sm">
                    {rel.title}
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                    {rel.releaseYear}
                    {rel.genres[0] ? ` · ${rel.genres[0]}` : ""}
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* YouTube Theater Dialog */}
      {theaterOpen && item.trailerYoutubeId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6">
          <div
            className="fixed inset-0 touch-none bg-black/85 backdrop-blur-sm"
            onClick={() => setTheaterOpen(false)}
            onWheel={(e) => e.preventDefault()}
            onTouchMove={(e) => e.preventDefault()}
          />
          <div className="relative z-10 w-full max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-black shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
              <span className="truncate text-xs font-semibold text-white">
                {item.title} — Official Trailer
              </span>
              <button
                type="button"
                onClick={() => setTheaterOpen(false)}
                aria-label="Close trailer"
                className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="aspect-video w-full">
              <iframe
                src={`https://www.youtube.com/embed/${item.trailerYoutubeId}?autoplay=1&rel=0`}
                title={`${item.title} Trailer`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

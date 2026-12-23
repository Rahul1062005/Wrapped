"use client";

import { ArrowRight, Crown, Dices, Loader2, Sparkles, Star, X } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import type { WrappedItem } from "@/lib/types";

interface SurpriseMeModalProps {
  open: boolean;
  onClose: () => void;
  activeYear: number;
  currentYearItems: WrappedItem[];
}

export function SurpriseMeModal({
  open,
  onClose,
  activeYear,
  currentYearItems,
}: SurpriseMeModalProps) {
  const [scope, setScope] = useState<"year" | "all">("all");
  const [filter, setFilter] = useState<"any" | "top-picks" | "high-rated">("any");
  const [allItems, setAllItems] = useState<WrappedItem[]>(currentYearItems);
  const [loading, setLoading] = useState(false);
  const [picked, setPicked] = useState<WrappedItem | null>(null);

  useBodyScrollLock(open);

  const pickRandom = useCallback(
    (sourceList: WrappedItem[], nextScope: "year" | "all", nextFilter: "any" | "top-picks" | "high-rated", avoidId?: string) => {
      let pool = nextScope === "year" ? currentYearItems : sourceList;
      if (nextFilter === "top-picks") pool = pool.filter((i) => i.isTopPick);
      if (nextFilter === "high-rated") pool = pool.filter((i) => (i.rating ?? 0) >= 8);
      if (pool.length === 0) {
        setPicked(null);
        return;
      }
      const candidates =
        pool.length > 1 && avoidId ? pool.filter((i) => i.id !== avoidId) : pool;
      const choice = candidates[Math.floor(Math.random() * candidates.length)];
      setPicked(choice ?? null);
    },
    [currentYearItems]
  );

  useEffect(() => {
    if (!open) return;
    let mounted = true;
    setLoading(true);
    fetch("/api/items?all=true")
      .then((r) => (r.ok ? r.json() : { items: currentYearItems }))
      .then((data: { items?: WrappedItem[] }) => {
        if (!mounted) return;
        const loaded = data.items && data.items.length > 0 ? data.items : currentYearItems;
        setAllItems(loaded);
        pickRandom(loaded, scope, filter);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <div
        className="fixed inset-0 touch-none bg-black/75 backdrop-blur-xs"
        onClick={onClose}
        onWheel={(e) => e.preventDefault()}
        onTouchMove={(e) => e.preventDefault()}
      />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-4 sm:px-6">
          <div>
            <p className="font-mono-label flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-[var(--accent)] uppercase">
              <Dices className="h-3.5 w-3.5" />
              SURPRISE ME
            </p>
            <h2 className="font-display-wide mt-1 text-base font-bold text-[var(--text-primary)]">
              Tonight&apos;s Random Pick
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close surprise picker"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          {/* Quick filter controls */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-0.5 text-[11px]">
              {(
                [
                  { id: "all", label: "All Years" },
                  { id: "year", label: String(activeYear) },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setScope(opt.id);
                    pickRandom(allItems, opt.id, filter);
                  }}
                  className={`rounded-md px-2.5 py-1 font-medium transition ${
                    scope === opt.id
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "text-[var(--text-muted)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex gap-1">
              {(
                [
                  { id: "any", label: "Any" },
                  { id: "high-rated", label: "8+" },
                  { id: "top-picks", label: "Picks" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setFilter(opt.id);
                    pickRandom(allItems, scope, opt.id);
                  }}
                  className={`rounded-md border px-2 py-1 text-[11px] font-medium transition ${
                    filter === opt.id
                      ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "border-[var(--border-subtle)] text-[var(--text-secondary)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs text-[var(--text-muted)]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[var(--accent)]" />
              Shuffling your archive...
            </div>
          ) : picked ? (
            <div className="flex gap-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/70 p-3.5">
              <div className="relative h-36 w-24 shrink-0 overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]">
                {picked.posterUrl ? (
                  <img
                    src={picked.posterUrl}
                    alt={picked.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center p-2 text-center text-[10px] text-[var(--text-muted)]">
                    {picked.title}
                  </div>
                )}
              </div>
              <div className="flex min-w-0 flex-1 flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono-label text-[9px] tracking-[0.14em] text-[var(--accent)] uppercase">
                      {picked.category} · {picked.year}
                    </span>
                    {picked.isTopPick && (
                      <Crown className="h-3 w-3 fill-amber-300 text-amber-300" />
                    )}
                    {typeof picked.rating === "number" && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-300">
                        <Star className="h-2.5 w-2.5 fill-amber-300" />
                        {picked.rating}
                      </span>
                    )}
                  </div>
                  <h3 className="mt-1 line-clamp-2 text-sm font-bold text-[var(--text-primary)]">
                    {picked.title}
                  </h3>
                  {picked.memoryTag && (
                    <p className="mt-1 inline-flex items-center gap-1 text-[10px] text-[var(--accent)]">
                      <Sparkles className="h-2.5 w-2.5" />
                      {picked.memoryTag}
                    </p>
                  )}
                  <p className="mt-1.5 line-clamp-2 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                    {picked.synopsis}
                  </p>
                </div>

                <Link
                  href={`/title/${picked.id}`}
                  onClick={onClose}
                  className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
                >
                  Open title page
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-dashed border-[var(--border-subtle)] px-4 py-8 text-center text-xs text-[var(--text-muted)]">
              No titles match this filter yet. Try switching to &ldquo;Any&rdquo; or adding more titles.
            </div>
          )}

          <button
            type="button"
            onClick={() => pickRandom(allItems, scope, filter, picked?.id)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition"
            style={{
              backgroundColor: "var(--accent)",
              color: "var(--accent-contrast)",
            }}
          >
            <Dices className="h-4 w-4" />
            Spin Again
          </button>
        </div>
      </div>
    </div>
  );
}

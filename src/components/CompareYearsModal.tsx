"use client";

import { ArrowLeftRight, Crown, Loader2, Star, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { CATEGORIES } from "@/lib/catalog";
import type { WrappedItem } from "@/lib/types";

interface CompareYearsModalProps {
  open: boolean;
  onClose: () => void;
  years: number[];
  activeYear: number;
}

function summarize(items: WrappedItem[]) {
  const rated = items.filter((i) => typeof i.rating === "number");
  const avg =
    rated.length > 0
      ? rated.reduce((s, i) => s + (i.rating ?? 0), 0) / rated.length
      : null;
  const picks = items.filter((i) => i.isTopPick);
  const byCategory = CATEGORIES.map((c) => ({
    id: c.id,
    label: c.label,
    count: items.filter((i) => i.category === c.id).length,
  }));
  return { total: items.length, avg, picks, byCategory };
}

export function CompareYearsModal({
  open,
  onClose,
  years,
  activeYear,
}: CompareYearsModalProps) {
  const [allItems, setAllItems] = useState<WrappedItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [yearA, setYearA] = useState<number>(activeYear);
  const [yearB, setYearB] = useState<number>(
    years.find((y) => y !== activeYear) ?? activeYear - 1
  );

  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setYearA(activeYear);
    setYearB(years.find((y) => y !== activeYear) ?? activeYear - 1);
    let mounted = true;
    setLoading(true);
    fetch("/api/items?all=true")
      .then((r) => (r.ok ? r.json() : { items: [] }))
      .then((data: { items?: WrappedItem[] }) => {
        if (mounted) setAllItems(data.items ?? []);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [open, activeYear, years]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const availableYears = useMemo(() => {
    const set = new Set<number>(years);
    for (const item of allItems) set.add(item.year);
    set.add(yearA);
    set.add(yearB);
    return Array.from(set).sort((a, b) => b - a);
  }, [years, allItems, yearA, yearB]);

  const statsA = useMemo(
    () => summarize(allItems.filter((i) => i.year === yearA)),
    [allItems, yearA]
  );
  const statsB = useMemo(
    () => summarize(allItems.filter((i) => i.year === yearB)),
    [allItems, yearB]
  );

  if (!open) return null;

  const maxCat = Math.max(
    1,
    ...statsA.byCategory.map((c) => c.count),
    ...statsB.byCategory.map((c) => c.count)
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <div
        className="fixed inset-0 touch-none bg-black/75 backdrop-blur-xs"
        onClick={onClose}
        onWheel={(e) => e.preventDefault()}
        onTouchMove={(e) => e.preventDefault()}
      />

      <div className="relative z-10 flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-4 sm:px-6">
          <div>
            <p className="font-mono-label flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-[var(--accent)] uppercase">
              <ArrowLeftRight className="h-3.5 w-3.5" />
              MULTI-YEAR COMPARISON
            </p>
            <h2 className="font-display-wide mt-1 text-base font-bold text-[var(--text-primary)] sm:text-lg">
              Compare Wrapped Years
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close comparison"
            className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="no-scrollbar space-y-6 overflow-y-auto overscroll-contain p-5 sm:p-6">
          {loading ? (
            <div className="flex items-center justify-center py-12 text-xs text-[var(--text-muted)]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[var(--accent)]" />
              Loading your Wrapped archives...
            </div>
          ) : (
            <>
              {/* Year Selectors */}
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={yearA}
                  onChange={(e) => setYearA(Number(e.target.value))}
                  className="rounded-xl border border-[var(--accent)]/60 bg-[var(--bg-primary)] px-3 py-2 text-sm font-semibold text-[var(--text-primary)] focus:outline-none"
                >
                  {availableYears.map((y) => (
                    <option key={y} value={y}>
                      {y} Wrapped
                    </option>
                  ))}
                </select>

                <select
                  value={yearB}
                  onChange={(e) => setYearB(Number(e.target.value))}
                  className="rounded-xl border border-[var(--border-strong)] bg-[var(--bg-primary)] px-3 py-2 text-sm font-semibold text-[var(--text-primary)] focus:outline-none"
                >
                  {availableYears.map((y) => (
                    <option key={y} value={y}>
                      {y} Wrapped
                    </option>
                  ))}
                </select>
              </div>

              {availableYears.length < 2 && (
                <p className="rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-primary)]/40 px-4 py-3 text-xs text-[var(--text-muted)]">
                  Create another year from the top-right year switcher (e.g.{" "}
                  {activeYear - 1}) or import past watches to compare side-by-side.
                </p>
              )}

              {/* Totals & Avg Rating */}
              <div className="grid grid-cols-2 gap-3">
                {[
                  { year: yearA, stats: statsA, accent: true },
                  { year: yearB, stats: statsB, accent: false },
                ].map(({ year, stats, accent }) => (
                  <div
                    key={year}
                    className={`rounded-xl border p-4 ${
                      accent
                        ? "border-[var(--accent)]/40 bg-[var(--accent-soft)]/30"
                        : "border-[var(--border-subtle)] bg-[var(--bg-primary)]/60"
                    }`}
                  >
                    <p className="font-mono-label text-[10px] tracking-[0.16em] text-[var(--text-muted)] uppercase">
                      {year}
                    </p>
                    <p className="font-display-wide mt-1 text-2xl font-extrabold text-[var(--text-primary)]">
                      {stats.total}{" "}
                      <span className="font-sans text-xs font-medium text-[var(--text-secondary)]">
                        titles
                      </span>
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs text-amber-300">
                      <Star className="h-3.5 w-3.5 fill-amber-300" />
                      {stats.avg !== null ? `${stats.avg.toFixed(1)} avg` : "No ratings yet"}
                    </p>
                  </div>
                ))}
              </div>

              {/* Category Bars Side by Side */}
              <div>
                <p className="font-mono-label mb-3 text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                  CATEGORY BREAKDOWN
                </p>
                <div className="space-y-3">
                  {CATEGORIES.map((cat, idx) => {
                    const a = statsA.byCategory[idx]?.count ?? 0;
                    const b = statsB.byCategory[idx]?.count ?? 0;
                    return (
                      <div key={cat.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[var(--text-primary)]">
                            {cat.label}
                          </span>
                          <span className="font-mono-label text-[11px] text-[var(--text-secondary)]">
                            <span className="text-[var(--accent)]">{a}</span> vs{" "}
                            {b}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-primary)]">
                            <div
                              className="h-full rounded-full"
                              style={{
                                width: `${a > 0 ? Math.max(5, (a / maxCat) * 100) : 0}%`,
                                backgroundColor: "var(--accent)",
                              }}
                            />
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-[var(--bg-primary)]">
                            <div
                              className="h-full rounded-full bg-[var(--text-secondary)]"
                              style={{
                                width: `${b > 0 ? Math.max(5, (b / maxCat) * 100) : 0}%`,
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Top Picks Comparison */}
              <div className="grid grid-cols-2 gap-3 border-t border-[var(--border-subtle)] pt-4">
                {[
                  { year: yearA, picks: statsA.picks },
                  { year: yearB, picks: statsB.picks },
                ].map(({ year, picks }) => (
                  <div key={year}>
                    <p className="font-mono-label mb-2 flex items-center gap-1 text-[10px] tracking-[0.14em] text-amber-300 uppercase">
                      <Crown className="h-3 w-3 fill-amber-300" />
                      {year} Picks
                    </p>
                    {picks.length > 0 ? (
                      <ul className="space-y-1 text-xs text-[var(--text-primary)]">
                        {picks.map((p) => (
                          <li key={p.id} className="truncate">
                            • {p.title}{" "}
                            <span className="text-[10px] text-[var(--text-muted)]">
                              ({p.category})
                            </span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-[var(--text-muted)]">None crowned</p>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

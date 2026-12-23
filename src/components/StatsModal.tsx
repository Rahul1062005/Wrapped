"use client";

import { BarChart3, Crown, Download, Repeat, Star, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { CATEGORIES, THEME_PALETTES } from "@/lib/catalog";
import type { PublicWrappedItem, ThemePalette, WrappedItem } from "@/lib/types";

type StatItem = WrappedItem | PublicWrappedItem;

interface StatsModalProps {
  open: boolean;
  onClose: () => void;
  displayName: string;
  year: number;
  palette: ThemePalette;
  items: StatItem[];
}

export function StatsModal({
  open,
  onClose,
  displayName,
  year,
  palette,
  items,
}: StatsModalProps) {
  const [downloading, setDownloading] = useState(false);

  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const stats = useMemo(() => {
    const rated = items.filter((i) => typeof i.rating === "number");
    const avgRating =
      rated.length > 0
        ? rated.reduce((sum, i) => sum + (i.rating ?? 0), 0) / rated.length
        : null;
    const rewatchCount = items.filter((i) => i.isRewatch).length;
    const topPicks = items.filter((i) => i.isTopPick);

    const byCategory = CATEGORIES.map((cat) => ({
      id: cat.id,
      label: cat.label,
      count: items.filter((i) => i.category === cat.id).length,
    }));
    const maxCat = Math.max(1, ...byCategory.map((c) => c.count));

    const genreCounts = new Map<string, number>();
    const creatorCounts = new Map<string, number>();
    for (const item of items) {
      for (const g of item.genres) {
        const key = g.trim();
        if (key) genreCounts.set(key, (genreCounts.get(key) ?? 0) + 1);
      }
      if (item.creator?.trim()) {
        const c = item.creator.trim();
        creatorCounts.set(c, (creatorCounts.get(c) ?? 0) + 1);
      }
    }

    const topGenres = Array.from(genreCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
    const topCreators = Array.from(creatorCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    const highestRated = [...rated]
      .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0))
      .slice(0, 5);

    return {
      total: items.length,
      ratedCount: rated.length,
      avgRating,
      rewatchCount,
      topPicks,
      byCategory,
      maxCat,
      topGenres,
      topCreators,
      highestRated,
    };
  }, [items]);

  if (!open) return null;

  const accentHex =
    THEME_PALETTES.find((p) => p.id === palette)?.swatch ?? "#e07a4b";

  async function handleDownloadStoryCard() {
    setDownloading(true);
    try {
      const W = 1080;
      const H = 1920;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      // Background
      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#12100e");
      bg.addColorStop(0.55, "#191512");
      bg.addColorStop(1, "#0d0b0a");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      // Subtle dot grid
      ctx.fillStyle = "rgba(255,255,255,0.06)";
      for (let x = 48; x < W; x += 48) {
        for (let y = 48; y < H; y += 48) {
          ctx.beginPath();
          ctx.arc(x, y, 1.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Top accent bar
      ctx.fillStyle = accentHex;
      ctx.fillRect(88, 120, 120, 8);

      // Label
      ctx.fillStyle = accentHex;
      ctx.font = "600 28px monospace";
      ctx.fillText(`${year} WRAPPED SUMMARY`, 88, 195);

      // Hero heading
      ctx.fillStyle = "#f7f3ee";
      ctx.font = "700 92px Georgia, serif";
      ctx.fillText(`${displayName}'s`, 88, 320);
      ctx.fillStyle = accentHex;
      ctx.font = "italic 600 104px Georgia, serif";
      ctx.fillText(`${year} Wrapped`, 88, 430);

      // Stat pills row
      const cards = [
        { label: "TOTAL TITLES", value: String(stats.total) },
        {
          label: "AVG RATING",
          value: stats.avgRating !== null ? stats.avgRating.toFixed(1) : "—",
        },
        { label: "REWATCHES", value: String(stats.rewatchCount) },
      ];
      cards.forEach((c, idx) => {
        const cx = 88 + idx * 308;
        const cy = 510;
        ctx.fillStyle = "rgba(255,255,255,0.05)";
        ctx.strokeStyle = "rgba(255,255,255,0.12)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cx, cy, 286, 170, 20);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = accentHex;
        ctx.font = "700 66px sans-serif";
        ctx.fillText(c.value, cx + 30, cy + 92);

        ctx.fillStyle = "rgba(247,243,238,0.6)";
        ctx.font = "600 22px monospace";
        ctx.fillText(c.label, cx + 30, cy + 138);
      });

      // Category breakdown bars
      ctx.fillStyle = "rgba(247,243,238,0.6)";
      ctx.font = "600 24px monospace";
      ctx.fillText("BY CATEGORY", 88, 770);

      stats.byCategory.forEach((cat, idx) => {
        const y = 830 + idx * 82;
        ctx.fillStyle = "#f7f3ee";
        ctx.font = "600 32px sans-serif";
        ctx.fillText(cat.label, 88, y);

        const barX = 330;
        const barW = 580;
        ctx.fillStyle = "rgba(255,255,255,0.08)";
        ctx.beginPath();
        ctx.roundRect(barX, y - 28, barW, 30, 15);
        ctx.fill();

        const fillW = cat.count > 0 ? Math.max(36, (cat.count / stats.maxCat) * barW) : 0;
        if (fillW > 0) {
          ctx.fillStyle = accentHex;
          ctx.beginPath();
          ctx.roundRect(barX, y - 28, fillW, 30, 15);
          ctx.fill();
        }

        ctx.fillStyle = "#f7f3ee";
        ctx.font = "700 30px monospace";
        ctx.fillText(String(cat.count), 940, y);
      });

      // Top picks section
      let nextY = 1285;
      if (stats.topPicks.length > 0) {
        ctx.fillStyle = "rgba(247,243,238,0.6)";
        ctx.font = "600 24px monospace";
        ctx.fillText("PICKS OF THE YEAR", 88, nextY);
        nextY += 54;

        stats.topPicks.slice(0, 5).forEach((p) => {
          ctx.fillStyle = "#fbbf24";
          ctx.font = "700 28px sans-serif";
          ctx.fillText("★", 88, nextY);
          ctx.fillStyle = "#f7f3ee";
          ctx.font = "600 34px sans-serif";
          const line = p.title.length > 34 ? `${p.title.slice(0, 33)}…` : p.title;
          ctx.fillText(line, 132, nextY);
          ctx.fillStyle = "rgba(247,243,238,0.5)";
          ctx.font = "500 22px monospace";
          ctx.fillText(p.category.toUpperCase(), 860, nextY);
          nextY += 58;
        });
      } else if (stats.highestRated.length > 0) {
        ctx.fillStyle = "rgba(247,243,238,0.6)";
        ctx.font = "600 24px monospace";
        ctx.fillText("HIGHEST RATED", 88, nextY);
        nextY += 54;

        stats.highestRated.slice(0, 5).forEach((p) => {
          ctx.fillStyle = "#f7f3ee";
          ctx.font = "600 34px sans-serif";
          const line = p.title.length > 34 ? `${p.title.slice(0, 33)}…` : p.title;
          ctx.fillText(line, 88, nextY);
          ctx.fillStyle = "#fbbf24";
          ctx.font = "700 30px monospace";
          ctx.fillText(`${p.rating?.toFixed(1) ?? ""}`, 910, nextY);
          nextY += 58;
        });
      }

      // Top genres
      if (stats.topGenres.length > 0) {
        ctx.fillStyle = "rgba(247,243,238,0.6)";
        ctx.font = "600 24px monospace";
        ctx.fillText("TOP GENRES", 88, 1665);
        ctx.fillStyle = accentHex;
        ctx.font = "600 32px sans-serif";
        ctx.fillText(
          stats.topGenres
            .slice(0, 4)
            .map(([g]) => g)
            .join("  ·  "),
          88,
          1725
        );
      }

      // Footer
      ctx.strokeStyle = "rgba(255,255,255,0.12)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(88, 1790);
      ctx.lineTo(W - 88, 1790);
      ctx.stroke();

      ctx.fillStyle = "rgba(247,243,238,0.5)";
      ctx.font = "500 26px monospace";
      ctx.fillText("WRAPPED · PERSONAL MEDIA ARCHIVE", 88, 1845);

      const url = canvas.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = url;
      a.download = `${displayName.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "my"}-${year}-wrapped.png`;
      a.click();
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <div
        className="fixed inset-0 touch-none bg-black/75 backdrop-blur-xs"
        onClick={onClose}
        onWheel={(e) => e.preventDefault()}
        onTouchMove={(e) => e.preventDefault()}
      />

      <div className="relative z-10 flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-subtle)] px-5 py-4 sm:px-6">
          <div className="min-w-0 flex-1">
            <p className="font-mono-label flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-[var(--accent)] uppercase">
              <BarChart3 className="h-3.5 w-3.5 shrink-0" />
              {year} WRAPPED STATS
            </p>
            <h2 className="font-display-wide mt-1 text-base font-bold text-[var(--text-primary)] sm:text-lg">
              {displayName}&apos;s Year in Numbers
            </h2>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              disabled={downloading || stats.total === 0}
              onClick={() => void handleDownloadStoryCard()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition disabled:opacity-40"
              style={{
                backgroundColor: "var(--accent)",
                color: "var(--accent-contrast)",
              }}
            >
              <Download className="h-3.5 w-3.5 shrink-0" />
              {downloading ? "Generating..." : "Download Story"}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close stats"
              className="shrink-0 rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="no-scrollbar space-y-6 overflow-x-hidden overflow-y-auto overscroll-contain p-5 sm:p-6">
          {/* Headline KPIs */}
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/70 p-4">
              <p className="font-display-wide text-2xl font-extrabold text-[var(--accent)] sm:text-3xl">
                {stats.total}
              </p>
              <p className="font-mono-label mt-1 text-[10px] tracking-[0.14em] text-[var(--text-muted)] uppercase">
                Total Titles
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/70 p-4">
              <p className="font-display-wide flex items-center gap-1 text-2xl font-extrabold text-amber-300 sm:text-3xl">
                <Star className="h-5 w-5 fill-amber-300" />
                {stats.avgRating !== null ? stats.avgRating.toFixed(1) : "—"}
              </p>
              <p className="font-mono-label mt-1 text-[10px] tracking-[0.14em] text-[var(--text-muted)] uppercase">
                Avg ({stats.ratedCount} rated)
              </p>
            </div>
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/70 p-4">
              <p className="font-display-wide flex items-center gap-1.5 text-2xl font-extrabold text-[var(--text-primary)] sm:text-3xl">
                <Repeat className="h-5 w-5 text-[var(--accent)]" />
                {stats.rewatchCount}
              </p>
              <p className="font-mono-label mt-1 text-[10px] tracking-[0.14em] text-[var(--text-muted)] uppercase">
                Rewatches
              </p>
            </div>
          </div>

          {/* By Category */}
          <div>
            <p className="font-mono-label mb-3 text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
              BY CATEGORY
            </p>
            <div className="space-y-2.5">
              {stats.byCategory.map((cat) => (
                <div key={cat.id} className="flex items-center gap-3">
                  <span className="w-24 shrink-0 text-xs font-medium text-[var(--text-secondary)]">
                    {cat.label}
                  </span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[var(--bg-primary)]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${cat.count > 0 ? Math.max(4, (cat.count / stats.maxCat) * 100) : 0}%`,
                        backgroundColor: "var(--accent)",
                      }}
                    />
                  </div>
                  <span className="font-mono-label w-7 text-right text-xs font-semibold text-[var(--text-primary)]">
                    {cat.count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Picks of the Year */}
          {stats.topPicks.length > 0 && (
            <div>
              <p className="font-mono-label mb-3 flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-amber-300 uppercase">
                <Crown className="h-3.5 w-3.5 fill-amber-300" />
                PICKS OF {year}
              </p>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {stats.topPicks.map((p) => (
                  <div
                    key={p.id}
                    className="flex min-w-0 items-center gap-3 overflow-hidden rounded-xl border border-amber-400/35 bg-[var(--bg-primary)]/60 p-2.5"
                  >
                    {p.posterUrl ? (
                      <img
                        src={p.posterUrl}
                        alt={p.title}
                        className="h-12 w-9 shrink-0 rounded object-cover"
                      />
                    ) : (
                      <div className="flex h-12 w-9 shrink-0 items-center justify-center rounded bg-[var(--bg-elevated)] text-[9px] text-[var(--text-muted)]">
                        {p.title.slice(0, 2)}
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-xs leading-snug font-semibold break-words text-[var(--text-primary)]">
                        {p.title}
                      </p>
                      <p className="font-mono-label mt-0.5 text-[10px] text-[var(--text-muted)] uppercase">
                        {p.category}
                        {typeof p.rating === "number" ? ` · ★ ${p.rating}` : ""}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Top Genres & Creators */}
          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <p className="font-mono-label mb-2.5 text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                TOP GENRES
              </p>
              {stats.topGenres.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {stats.topGenres.map(([genre, count]) => (
                    <span
                      key={genre}
                      className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)]/70 px-2.5 py-1 text-[11px] text-[var(--text-secondary)]"
                    >
                      {genre}{" "}
                      <span className="font-mono-label text-[var(--accent)]">
                        {count}
                      </span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  No genres recorded yet.
                </p>
              )}
            </div>

            <div>
              <p className="font-mono-label mb-2.5 text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                TOP CREATORS &amp; STUDIOS
              </p>
              {stats.topCreators.length > 0 ? (
                <div className="space-y-1.5">
                  {stats.topCreators.map(([creator, count]) => (
                    <div
                      key={creator}
                      className="flex items-center justify-between text-xs"
                    >
                      <span className="truncate text-[var(--text-primary)]">
                        {creator}
                      </span>
                      <span className="font-mono-label text-[10px] text-[var(--text-muted)]">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[var(--text-muted)]">
                  No creators recorded yet.
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { ArrowLeft, ArrowRight, Crown, GripVertical, Plus, Star } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import type { SectionMeta } from "@/lib/catalog";
import type { CategoryId, PublicWrappedItem, WrappedItem } from "@/lib/types";
import { LongArrow } from "./LongArrow";

type BannerItem = WrappedItem | PublicWrappedItem;

interface SectionBannerProps {
  section: SectionMeta;
  year: number;
  category: CategoryId;
  items: BannerItem[];
  expanded: boolean;
  onToggle: () => void;
  onAddClick?: (section: SectionMeta) => void;
  readOnly?: boolean;
  onItemClick?: (item: BannerItem) => void;
  canReorder?: boolean;
  showRank?: boolean;
  onReorder?: (orderedIds: string[]) => void;
  onBeforeNavigate?: () => void;
}

const COLOR_STYLES: Record<
  SectionMeta["color"],
  {
    accent: string;
    gradientIdle: string;
    gradientHover: string;
    lineIdle: string;
    lineHover: string;
    badgeBorder: string;
  }
> = {
  blue: {
    accent: "#2eb4ef",
    gradientIdle:
      "linear-gradient(90deg, rgba(46, 180, 239, 0.21) 0%, rgba(46, 180, 239, 0.09) 46%, transparent 84%)",
    gradientHover:
      "linear-gradient(90deg, rgba(46, 180, 239, 0.38) 0%, rgba(46, 180, 239, 0.2) 48%, rgba(46, 180, 239, 0.05) 78%, transparent 92%)",
    lineIdle:
      "linear-gradient(90deg, rgba(46, 180, 239, 0.48) 0%, rgba(46, 180, 239, 0.16) 56%, transparent 88%)",
    lineHover:
      "linear-gradient(90deg, rgba(46, 180, 239, 0.85) 0%, rgba(46, 180, 239, 0.34) 62%, transparent 94%)",
    badgeBorder: "rgba(46, 180, 239, 0.55)",
  },
  emerald: {
    accent: "#24cc87",
    gradientIdle:
      "linear-gradient(90deg, rgba(36, 204, 135, 0.2) 0%, rgba(36, 204, 135, 0.08) 46%, transparent 84%)",
    gradientHover:
      "linear-gradient(90deg, rgba(36, 204, 135, 0.36) 0%, rgba(36, 204, 135, 0.18) 48%, rgba(36, 204, 135, 0.04) 78%, transparent 92%)",
    lineIdle:
      "linear-gradient(90deg, rgba(36, 204, 135, 0.46) 0%, rgba(36, 204, 135, 0.15) 56%, transparent 88%)",
    lineHover:
      "linear-gradient(90deg, rgba(36, 204, 135, 0.85) 0%, rgba(36, 204, 135, 0.34) 62%, transparent 94%)",
    badgeBorder: "rgba(36, 204, 135, 0.55)",
  },
  amber: {
    accent: "#eeb01e",
    gradientIdle:
      "linear-gradient(90deg, rgba(238, 176, 30, 0.2) 0%, rgba(238, 176, 30, 0.08) 46%, transparent 84%)",
    gradientHover:
      "linear-gradient(90deg, rgba(238, 176, 30, 0.36) 0%, rgba(238, 176, 30, 0.18) 48%, rgba(238, 176, 30, 0.04) 78%, transparent 92%)",
    lineIdle:
      "linear-gradient(90deg, rgba(238, 176, 30, 0.46) 0%, rgba(238, 176, 30, 0.15) 56%, transparent 88%)",
    lineHover:
      "linear-gradient(90deg, rgba(238, 176, 30, 0.85) 0%, rgba(238, 176, 30, 0.34) 62%, transparent 94%)",
    badgeBorder: "rgba(238, 176, 30, 0.55)",
  },
  rose: {
    accent: "#e85470",
    gradientIdle:
      "linear-gradient(90deg, rgba(232, 84, 112, 0.2) 0%, rgba(232, 84, 112, 0.08) 46%, transparent 84%)",
    gradientHover:
      "linear-gradient(90deg, rgba(232, 84, 112, 0.36) 0%, rgba(232, 84, 112, 0.18) 48%, rgba(232, 84, 112, 0.04) 78%, transparent 92%)",
    lineIdle:
      "linear-gradient(90deg, rgba(232, 84, 112, 0.46) 0%, rgba(232, 84, 112, 0.15) 56%, transparent 88%)",
    lineHover:
      "linear-gradient(90deg, rgba(232, 84, 112, 0.85) 0%, rgba(232, 84, 112, 0.34) 62%, transparent 94%)",
    badgeBorder: "rgba(232, 84, 112, 0.55)",
  },
  violet: {
    accent: "#a78bfa",
    gradientIdle:
      "linear-gradient(90deg, rgba(167, 139, 250, 0.2) 0%, rgba(167, 139, 250, 0.08) 46%, transparent 84%)",
    gradientHover:
      "linear-gradient(90deg, rgba(167, 139, 250, 0.36) 0%, rgba(167, 139, 250, 0.18) 48%, rgba(167, 139, 250, 0.04) 78%, transparent 92%)",
    lineIdle:
      "linear-gradient(90deg, rgba(167, 139, 250, 0.46) 0%, rgba(167, 139, 250, 0.15) 56%, transparent 88%)",
    lineHover:
      "linear-gradient(90deg, rgba(167, 139, 250, 0.85) 0%, rgba(167, 139, 250, 0.34) 62%, transparent 94%)",
    badgeBorder: "rgba(167, 139, 250, 0.55)",
  },
};

export function SectionBanner({
  section,
  year,
  category,
  items,
  expanded,
  onToggle,
  onAddClick,
  readOnly = false,
  onItemClick,
  canReorder = false,
  showRank = false,
  onReorder,
  onBeforeNavigate,
}: SectionBannerProps) {
  const palette = COLOR_STYLES[section.color] ?? COLOR_STYLES.blue;
  const title = section.getTitle(year);
  const description = section.getDescription(year, category);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  const reorderEnabled = !readOnly && canReorder && Boolean(onReorder) && items.length > 1;

  function moveItem(fromId: string, toId: string) {
    if (!onReorder || fromId === toId) return;
    const ids = items.map((i) => i.id);
    const fromIdx = ids.indexOf(fromId);
    const toIdx = ids.indexOf(toId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = ids.splice(fromIdx, 1);
    ids.splice(toIdx, 0, moved);
    onReorder(ids);
  }

  function nudgeItem(index: number, delta: -1 | 1) {
    if (!onReorder) return;
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const ids = items.map((i) => i.id);
    [ids[index], ids[target]] = [ids[target], ids[index]];
    onReorder(ids);
  }

  return (
    <section className="space-y-6">
      {/* Open-Ended Banner Header */}
      <button
        type="button"
        onClick={onToggle}
        className="group relative flex w-full cursor-pointer items-center justify-between gap-4 border-0 bg-transparent px-7 py-7 text-left outline-none transition-colors duration-300 focus:outline-none focus-visible:outline-none sm:px-9 sm:py-8"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 bottom-0 left-0 w-[4px] origin-center transition-all duration-300 ease-out group-hover:-top-1 group-hover:-bottom-1 group-hover:w-[7px]"
          style={{
            backgroundColor: palette.accent,
            boxShadow: `0 0 14px ${palette.accent}55`,
          }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px transition-opacity duration-300 group-hover:opacity-0"
          style={{ backgroundImage: palette.lineIdle }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ backgroundImage: palette.lineHover }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px transition-opacity duration-300 group-hover:opacity-0"
          style={{ backgroundImage: palette.lineIdle }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ backgroundImage: palette.lineHover }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300 group-hover:opacity-0"
          style={{ backgroundImage: palette.gradientIdle }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ backgroundImage: palette.gradientHover }}
        />

        <div className="relative z-10 min-w-0 flex-1">
          <div className="mb-2.5 flex flex-wrap items-center gap-2.5">
            <span
              className="font-mono-label text-xs font-semibold tracking-[0.16em]"
              style={{ color: palette.accent }}
            >
              {section.number}
            </span>
            <span
              className="font-mono-label rounded-[2px] border px-2.5 py-0.5 text-[11px] font-medium tracking-[0.14em] uppercase"
              style={{
                color: palette.accent,
                borderColor: palette.badgeBorder,
              }}
            >
              {items.length} {items.length === 1 ? "TITLE" : "TITLES"}
            </span>
            {section.isCustom && (
              <span className="font-mono-label rounded-[2px] border border-[var(--border-subtle)] px-2 py-0.5 text-[10px] tracking-[0.14em] text-[var(--text-muted)] uppercase">
                Custom
              </span>
            )}
          </div>

          <div className="origin-left transition-transform duration-300 ease-out group-hover:translate-x-4 group-hover:-translate-y-0.5 group-hover:scale-[1.06]">
            <h3 className="font-display-wide origin-left text-[1.85rem] leading-[1.04] font-extrabold tracking-[-0.02em] text-[var(--text-primary)] sm:inline-block sm:scale-x-[1.28] sm:scale-y-[0.88] sm:text-[2.4rem] md:text-[2.6rem]">
              {title}
            </h3>
          </div>

          <p className="mt-2.5 origin-left text-[13px] text-[var(--text-secondary)] transition-all duration-300 ease-out group-hover:translate-x-2 group-hover:-translate-y-0.5 group-hover:scale-[1.02] group-hover:text-[var(--text-primary)] sm:text-[14.5px]">
            {description}
          </p>
        </div>

        <span
          className="relative z-10 flex h-12 w-12 shrink-0 items-center justify-center transition-transform duration-300 ease-out group-hover:translate-x-3 sm:mr-2"
          style={{ color: palette.accent }}
        >
          {expanded ? (
            <LongArrow direction="down" className="h-9 w-5" strokeWidth={2} />
          ) : (
            <LongArrow direction="right" className="h-5 w-10" strokeWidth={2} />
          )}
        </span>
      </button>

      {/* Expanded Grid with optional + Add Tile & Drag-and-Drop ranking */}
      {expanded && (
        readOnly && items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[var(--border-subtle)] bg-[var(--bg-elevated)]/35 px-5 py-8 text-center text-xs text-[var(--text-muted)]">
            No titles added in this section yet.
          </div>
        ) : (
          <div className="space-y-3">
            {reorderEnabled && (
              <p className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                <GripVertical className="h-3.5 w-3.5 text-[var(--accent)]" />
                Drag cards (or use ← / → arrows) to rank titles in this section.
              </p>
            )}

            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5">
              {items.map((item, idx) => {
                const isDragging = dragId === item.id;
                const isOver = overId === item.id && dragId !== item.id;

                const cardVisual = (
                  <>
                    <div
                      className={`relative aspect-[2/3] w-full overflow-hidden rounded-lg border bg-[var(--bg-card)] transition ${
                        item.isTopPick
                          ? "border-amber-400 shadow-[0_0_20px_rgba(251,191,36,0.28)] ring-1 ring-amber-400/60"
                          : isOver
                          ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/40"
                          : "border-[var(--border-subtle)] group-hover:border-[var(--accent)]"
                      }`}
                    >
                      {item.posterUrl ? (
                        <img
                          src={item.posterUrl}
                          alt={item.title}
                          draggable={false}
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center p-4 text-center text-xs text-[var(--text-muted)]">
                          {item.title}
                        </div>
                      )}

                      {/* Top-left badges: Crown / Rewatch */}
                      <div className="absolute top-2 left-2 flex flex-col gap-1">
                        {item.isTopPick && (
                          <span
                            title="Pick of the Year"
                            className="inline-flex items-center gap-1 rounded-md border border-amber-200/80 bg-amber-400 px-2 py-1 text-[10px] font-extrabold tracking-[0.06em] text-black uppercase shadow-[0_0_16px_rgba(251,191,36,0.65)]"
                          >
                            <Crown className="h-3.5 w-3.5 fill-black" />
                            Pick
                          </span>
                        )}
                        {item.isRewatch && (
                          <span className="font-mono-label rounded bg-black/75 px-1.5 py-0.5 text-[9px] tracking-[0.12em] text-white uppercase backdrop-blur-xs">
                            {category === "games" ? "Replay" : "Rewatch"}
                          </span>
                        )}
                      </div>

                      {/* Top-right rating pill */}
                      {typeof item.rating === "number" && (
                        <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300 backdrop-blur-xs">
                          <Star className="h-2.5 w-2.5 fill-amber-300" />
                          {item.rating % 1 === 0 ? item.rating.toFixed(0) : item.rating.toFixed(1)}
                        </span>
                      )}

                      {/* Bottom-left rank number */}
                      {showRank && items.length > 1 && (
                        <span className="font-mono-label absolute bottom-2 left-2 rounded bg-black/80 px-1.5 py-0.5 text-[10px] font-semibold text-white backdrop-blur-xs">
                          #{idx + 1}
                        </span>
                      )}
                    </div>

                    <p className="mt-2 truncate text-xs font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent)] sm:text-sm">
                      {item.title}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                      {item.releaseYear}
                      {item.genres[0] ? ` · ${item.genres[0]}` : ""}
                    </p>
                  </>
                );

                return (
                  <div
                    key={item.id}
                    draggable={reorderEnabled}
                    onDragStart={(e) => {
                      if (!reorderEnabled) return;
                      setDragId(item.id);
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", item.id);
                    }}
                    onDragOver={(e) => {
                      if (!reorderEnabled || !dragId) return;
                      e.preventDefault();
                      e.dataTransfer.dropEffect = "move";
                      if (overId !== item.id) setOverId(item.id);
                    }}
                    onDragLeave={() => {
                      if (overId === item.id) setOverId(null);
                    }}
                    onDrop={(e) => {
                      if (!reorderEnabled) return;
                      e.preventDefault();
                      const fromId = dragId || e.dataTransfer.getData("text/plain");
                      if (fromId) moveItem(fromId, item.id);
                      setDragId(null);
                      setOverId(null);
                    }}
                    onDragEnd={() => {
                      setDragId(null);
                      setOverId(null);
                    }}
                    className={`relative flex flex-col transition-opacity ${
                      isDragging ? "opacity-45" : "opacity-100"
                    } ${reorderEnabled ? "cursor-grab active:cursor-grabbing" : ""}`}
                  >
                    {onItemClick ? (
                      <button
                        type="button"
                        onClick={() => onItemClick(item)}
                        className="group flex flex-col text-left focus:outline-none"
                      >
                        {cardVisual}
                      </button>
                    ) : (
                      <Link
                        href={`/title/${item.id}`}
                        onClick={() => onBeforeNavigate?.()}
                        className="group flex flex-col"
                      >
                        {cardVisual}
                      </Link>
                    )}

                    {reorderEnabled && (
                      <div className="mt-1.5 flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => nudgeItem(idx, -1)}
                          aria-label={`Move ${item.title} earlier`}
                          className="inline-flex h-6 w-6 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-30"
                        >
                          <ArrowLeft className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === items.length - 1}
                          onClick={() => nudgeItem(idx, 1)}
                          aria-label={`Move ${item.title} later`}
                          className="inline-flex h-6 w-6 items-center justify-center rounded border border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-muted)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-30"
                        >
                          <ArrowRight className="h-3 w-3" />
                        </button>
                        <span className="font-mono-label ml-auto text-[10px] text-[var(--text-muted)]">
                          #{idx + 1}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Empty Plus Tile (editable mode only) */}
              {!readOnly && onAddClick && (
                <button
                  type="button"
                  onClick={() => onAddClick(section)}
                  className="group flex flex-col text-left focus:outline-none"
                >
                  <div className="flex aspect-[2/3] w-full flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)]/55 p-4 backdrop-blur-[1px] transition group-hover:border-[var(--accent)] group-hover:bg-[var(--accent-soft)]">
                    <span className="flex h-12 w-12 items-center justify-center rounded-full border border-[var(--border-strong)] bg-[var(--bg-primary)] text-[var(--text-secondary)] transition group-hover:scale-105 group-hover:border-[var(--accent)] group-hover:text-[var(--accent)]">
                      <Plus className="h-5 w-5" />
                    </span>
                    <span className="font-mono-label text-center text-[10px] tracking-[0.16em] text-[var(--text-muted)] uppercase transition group-hover:text-[var(--accent)]">
                      Add Title
                    </span>
                  </div>
                  <p className="mt-2 truncate text-xs font-medium text-[var(--text-secondary)] group-hover:text-[var(--text-primary)]">
                    Empty Slot
                  </p>
                  <p className="mt-0.5 truncate text-[11px] text-[var(--text-muted)]">
                    Tap + to search &amp; add
                  </p>
                </button>
              )}
            </div>
          </div>
        )
      )}
    </section>
  );
}

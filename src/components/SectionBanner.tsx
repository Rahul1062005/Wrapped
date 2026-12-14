"use client";

import { ArrowDown, ArrowRight, Plus } from "lucide-react";
import type { SectionMeta } from "@/lib/catalog";
import type { CategoryId, WrappedItem } from "@/lib/types";

interface SectionBannerProps {
  section: SectionMeta;
  year: number;
  category: CategoryId;
  items: WrappedItem[];
  expanded: boolean;
  onToggle: () => void;
  onAddClick: (section: SectionMeta) => void;
}

const COLOR_STYLES: Record<
  SectionMeta["color"],
  {
    accent: string;
    gradientIdle: string;
    gradientHover: string;
    borderHover: string;
    badgeBorder: string;
    glowShadow: string;
  }
> = {
  blue: {
    accent: "#38a3e0",
    gradientIdle:
      "linear-gradient(90deg, rgba(56, 163, 224, 0.14) 0%, rgba(56, 163, 224, 0.04) 55%, transparent 100%)",
    gradientHover:
      "linear-gradient(90deg, rgba(56, 163, 224, 0.34) 0%, rgba(56, 163, 224, 0.15) 48%, rgba(56, 163, 224, 0.03) 82%, transparent 100%)",
    borderHover: "rgba(56, 163, 224, 0.45)",
    badgeBorder: "rgba(56, 163, 224, 0.45)",
    glowShadow: "0 12px 36px -14px rgba(56, 163, 224, 0.28)",
  },
  emerald: {
    accent: "#28c281",
    gradientIdle:
      "linear-gradient(90deg, rgba(40, 194, 129, 0.14) 0%, rgba(40, 194, 129, 0.04) 55%, transparent 100%)",
    gradientHover:
      "linear-gradient(90deg, rgba(40, 194, 129, 0.32) 0%, rgba(40, 194, 129, 0.14) 48%, rgba(40, 194, 129, 0.03) 82%, transparent 100%)",
    borderHover: "rgba(40, 194, 129, 0.45)",
    badgeBorder: "rgba(40, 194, 129, 0.45)",
    glowShadow: "0 12px 36px -14px rgba(40, 194, 129, 0.25)",
  },
  amber: {
    accent: "#e5a91a",
    gradientIdle:
      "linear-gradient(90deg, rgba(229, 169, 26, 0.14) 0%, rgba(229, 169, 26, 0.04) 55%, transparent 100%)",
    gradientHover:
      "linear-gradient(90deg, rgba(229, 169, 26, 0.32) 0%, rgba(229, 169, 26, 0.14) 48%, rgba(229, 169, 26, 0.03) 82%, transparent 100%)",
    borderHover: "rgba(229, 169, 26, 0.45)",
    badgeBorder: "rgba(229, 169, 26, 0.45)",
    glowShadow: "0 12px 36px -14px rgba(229, 169, 26, 0.25)",
  },
  rose: {
    accent: "#e0526d",
    gradientIdle:
      "linear-gradient(90deg, rgba(224, 82, 109, 0.14) 0%, rgba(224, 82, 109, 0.04) 55%, transparent 100%)",
    gradientHover:
      "linear-gradient(90deg, rgba(224, 82, 109, 0.32) 0%, rgba(224, 82, 109, 0.14) 48%, rgba(224, 82, 109, 0.03) 82%, transparent 100%)",
    borderHover: "rgba(224, 82, 109, 0.45)",
    badgeBorder: "rgba(224, 82, 109, 0.45)",
    glowShadow: "0 12px 36px -14px rgba(224, 82, 109, 0.25)",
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
}: SectionBannerProps) {
  const palette = COLOR_STYLES[section.color];
  const title = section.getTitle(year);
  const description = section.getDescription(year, category);

  return (
    <section className="space-y-5">
      {/* Banner Header */}
      <button
        type="button"
        onClick={onToggle}
        className="group relative flex w-full items-center justify-between gap-4 overflow-hidden rounded-sm border border-[var(--border-subtle)] border-l-[3px] bg-[var(--bg-elevated)]/65 px-5 py-6 text-left backdrop-blur-[1px] transition-all duration-300 sm:px-8 sm:py-7"
        style={{
          borderLeftColor: palette.accent,
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = palette.borderHover;
          e.currentTarget.style.borderLeftColor = palette.accent;
          e.currentTarget.style.boxShadow = palette.glowShadow;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = "";
          e.currentTarget.style.borderLeftColor = palette.accent;
          e.currentTarget.style.boxShadow = "";
        }}
      >
        {/* Idle gradient layer */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300 group-hover:opacity-0"
          style={{ backgroundImage: palette.gradientIdle }}
        />
        {/* Rich hover gradient layer (Image 4 style) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ backgroundImage: palette.gradientHover }}
        />

        <div className="relative z-10 min-w-0 flex-1">
          <div className="mb-3 flex items-center gap-2.5">
            <span
              className="font-mono-label text-[11px] font-semibold tracking-[0.16em]"
              style={{ color: palette.accent }}
            >
              {section.number}
            </span>
            <span
              className="font-mono-label rounded-sm border px-2 py-0.5 text-[10px] tracking-[0.14em] uppercase"
              style={{
                color: palette.accent,
                borderColor: palette.badgeBorder,
              }}
            >
              {items.length} {items.length === 1 ? "TITLE" : "TITLES"}
            </span>
          </div>

          <h3 className="font-display-wide text-[1.55rem] leading-[1.1] font-extrabold tracking-tight text-[var(--text-primary)] transition-transform duration-300 group-hover:translate-x-2 sm:text-[2.1rem] md:text-[2.45rem]">
            {title}
          </h3>

          <p className="mt-2.5 text-xs text-[var(--text-secondary)] sm:text-[13px]">
            {description}
          </p>
        </div>

        <span
          className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform duration-300 group-hover:translate-x-1.5"
          style={{ color: palette.accent }}
        >
          {expanded ? (
            <ArrowDown className="h-5 w-5" />
          ) : (
            <ArrowRight className="h-5 w-5" />
          )}
        </span>
      </button>

      {/* Expanded Grid with empty + Add Tile */}
      {expanded && (
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 md:grid-cols-4 lg:grid-cols-5">
          {items.map((item) => (
            <div key={item.id} className="group flex flex-col">
              <div className="relative aspect-[2/3] w-full overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)]">
                {item.posterUrl ? (
                  <img
                    src={item.posterUrl}
                    alt={item.title}
                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                  />
                ) : (
                  <div className="flex h-full items-center justify-center p-4 text-center text-xs text-[var(--text-muted)]">
                    {item.title}
                  </div>
                )}
              </div>
              <p className="mt-2 truncate text-xs font-semibold text-[var(--text-primary)] sm:text-sm">
                {item.title}
              </p>
              <p className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">
                {item.releaseYear}
                {item.genres[0] ? ` · ${item.genres[0]}` : ""}
              </p>
            </div>
          ))}

          {/* Empty Plus Tile */}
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
        </div>
      )}
    </section>
  );
}

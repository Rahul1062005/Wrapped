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
    lineIdle: string;
    lineHover: string;
    badgeBorder: string;
    glowShadow: string;
  }
> = {
  blue: {
    accent: "#38a3e0",
    gradientIdle:
      "linear-gradient(90deg, rgba(56, 163, 224, 0.15) 0%, rgba(56, 163, 224, 0.06) 42%, transparent 82%)",
    gradientHover:
      "linear-gradient(90deg, rgba(56, 163, 224, 0.36) 0%, rgba(56, 163, 224, 0.18) 45%, rgba(56, 163, 224, 0.04) 76%, transparent 94%)",
    lineIdle:
      "linear-gradient(90deg, rgba(56, 163, 224, 0.35) 0%, rgba(56, 163, 224, 0.1) 52%, transparent 86%)",
    lineHover:
      "linear-gradient(90deg, rgba(56, 163, 224, 0.78) 0%, rgba(56, 163, 224, 0.28) 58%, transparent 92%)",
    badgeBorder: "rgba(56, 163, 224, 0.45)",
    glowShadow: "0 18px 44px -16px rgba(56, 163, 224, 0.34)",
  },
  emerald: {
    accent: "#28c281",
    gradientIdle:
      "linear-gradient(90deg, rgba(40, 194, 129, 0.14) 0%, rgba(40, 194, 129, 0.05) 42%, transparent 82%)",
    gradientHover:
      "linear-gradient(90deg, rgba(40, 194, 129, 0.34) 0%, rgba(40, 194, 129, 0.16) 45%, rgba(40, 194, 129, 0.03) 76%, transparent 94%)",
    lineIdle:
      "linear-gradient(90deg, rgba(40, 194, 129, 0.35) 0%, rgba(40, 194, 129, 0.1) 52%, transparent 86%)",
    lineHover:
      "linear-gradient(90deg, rgba(40, 194, 129, 0.78) 0%, rgba(40, 194, 129, 0.28) 58%, transparent 92%)",
    badgeBorder: "rgba(40, 194, 129, 0.45)",
    glowShadow: "0 18px 44px -16px rgba(40, 194, 129, 0.3)",
  },
  amber: {
    accent: "#e5a91a",
    gradientIdle:
      "linear-gradient(90deg, rgba(229, 169, 26, 0.14) 0%, rgba(229, 169, 26, 0.05) 42%, transparent 82%)",
    gradientHover:
      "linear-gradient(90deg, rgba(229, 169, 26, 0.34) 0%, rgba(229, 169, 26, 0.16) 45%, rgba(229, 169, 26, 0.03) 76%, transparent 94%)",
    lineIdle:
      "linear-gradient(90deg, rgba(229, 169, 26, 0.35) 0%, rgba(229, 169, 26, 0.1) 52%, transparent 86%)",
    lineHover:
      "linear-gradient(90deg, rgba(229, 169, 26, 0.78) 0%, rgba(229, 169, 26, 0.28) 58%, transparent 92%)",
    badgeBorder: "rgba(229, 169, 26, 0.45)",
    glowShadow: "0 18px 44px -16px rgba(229, 169, 26, 0.3)",
  },
  rose: {
    accent: "#e0526d",
    gradientIdle:
      "linear-gradient(90deg, rgba(224, 82, 109, 0.14) 0%, rgba(224, 82, 109, 0.05) 42%, transparent 82%)",
    gradientHover:
      "linear-gradient(90deg, rgba(224, 82, 109, 0.34) 0%, rgba(224, 82, 109, 0.16) 45%, rgba(224, 82, 109, 0.03) 76%, transparent 94%)",
    lineIdle:
      "linear-gradient(90deg, rgba(224, 82, 109, 0.35) 0%, rgba(224, 82, 109, 0.1) 52%, transparent 86%)",
    lineHover:
      "linear-gradient(90deg, rgba(224, 82, 109, 0.78) 0%, rgba(224, 82, 109, 0.28) 58%, transparent 92%)",
    badgeBorder: "rgba(224, 82, 109, 0.45)",
    glowShadow: "0 18px 44px -16px rgba(224, 82, 109, 0.3)",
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
    <section className="space-y-6">
      {/* Open-Ended Banner Header with Pop-Out Hover */}
      <button
        type="button"
        onClick={onToggle}
        className="group relative flex w-full cursor-pointer items-center justify-between gap-4 border-0 border-l-[3px] bg-transparent px-6 py-8 text-left outline-none transition-all duration-300 ease-out hover:-translate-y-1 hover:scale-[1.008] focus:outline-none focus-visible:outline-none sm:px-9 sm:py-10"
        style={{
          borderLeftColor: palette.accent,
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.boxShadow = palette.glowShadow;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.boxShadow = "";
        }}
      >
        {/* Top fading border (open at right end) */}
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

        {/* Bottom fading border (open at right end) */}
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

        {/* Idle open-ended gradient wash */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300 group-hover:opacity-0"
          style={{ backgroundImage: palette.gradientIdle }}
        />
        {/* Pop-out hover gradient wash */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ backgroundImage: palette.gradientHover }}
        />

        <div className="relative z-10 min-w-0 flex-1">
          <div className="mb-3.5 flex items-center gap-3">
            <span
              className="font-mono-label text-[11px] font-semibold tracking-[0.18em]"
              style={{ color: palette.accent }}
            >
              {section.number}
            </span>
            <span
              className="font-mono-label rounded-[2px] border px-2 py-0.5 text-[10px] tracking-[0.14em] uppercase"
              style={{
                color: palette.accent,
                borderColor: palette.badgeBorder,
              }}
            >
              {items.length} {items.length === 1 ? "TITLE" : "TITLES"}
            </span>
          </div>

          <h3 className="font-display-wide text-[1.75rem] leading-[1.08] font-extrabold tracking-[-0.02em] text-[var(--text-primary)] transition-transform duration-300 ease-out group-hover:translate-x-3 sm:text-[2.35rem] md:text-[2.75rem]">
            {title}
          </h3>

          <p className="mt-3 text-xs text-[var(--text-secondary)] sm:text-[13px]">
            {description}
          </p>
        </div>

        <span
          className="relative z-10 flex h-10 w-10 shrink-0 items-center justify-center transition-transform duration-300 ease-out group-hover:translate-x-2 sm:mr-2"
          style={{ color: palette.accent }}
        >
          {expanded ? (
            <ArrowDown className="h-6 w-6" strokeWidth={1.75} />
          ) : (
            <ArrowRight className="h-6 w-6" strokeWidth={1.75} />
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

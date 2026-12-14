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
    leftGlowIdle: string;
    leftGlowHover: string;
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
    leftGlowIdle: "-6px 0 22px -10px rgba(46, 180, 239, 0.28)",
    leftGlowHover: "-10px 0 34px -6px rgba(46, 180, 239, 0.55)",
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
    leftGlowIdle: "-6px 0 22px -10px rgba(36, 204, 135, 0.26)",
    leftGlowHover: "-10px 0 34px -6px rgba(36, 204, 135, 0.52)",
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
    leftGlowIdle: "-6px 0 22px -10px rgba(238, 176, 30, 0.26)",
    leftGlowHover: "-10px 0 34px -6px rgba(238, 176, 30, 0.52)",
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
    leftGlowIdle: "-6px 0 22px -10px rgba(232, 84, 112, 0.26)",
    leftGlowHover: "-10px 0 34px -6px rgba(232, 84, 112, 0.52)",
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
      {/* Open-Ended Banner Header matching Image 1 */}
      <button
        type="button"
        onClick={onToggle}
        className="group relative flex w-full cursor-pointer items-center justify-between gap-4 border-0 border-l-[4px] bg-transparent px-6 py-6 text-left outline-none transition-all duration-300 ease-out hover:translate-x-3 hover:-translate-y-1 hover:scale-[1.018] focus:outline-none focus-visible:outline-none sm:px-8 sm:py-7"
        style={{
          borderLeftColor: palette.accent,
          boxShadow: palette.leftGlowIdle,
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.boxShadow = palette.leftGlowHover;
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.boxShadow = palette.leftGlowIdle;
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
        {/* Pop-out glowing hover gradient wash */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{ backgroundImage: palette.gradientHover }}
        />

        <div className="relative z-10 min-w-0 flex-1">
          <div className="mb-2.5 flex items-center gap-3">
            <span
              className="font-mono-label text-[11px] font-semibold tracking-[0.16em]"
              style={{ color: palette.accent }}
            >
              {section.number}
            </span>
            <span
              className="font-mono-label rounded-[2px] border px-2.5 py-0.5 text-[10px] font-medium tracking-[0.14em] uppercase"
              style={{
                color: palette.accent,
                borderColor: palette.badgeBorder,
              }}
            >
              {items.length} {items.length === 1 ? "TITLE" : "TITLES"}
            </span>
          </div>

          <div className="transition-transform duration-300 ease-out group-hover:translate-x-2">
            <h3 className="font-display-wide origin-left text-[1.7rem] leading-[1.04] font-extrabold tracking-[-0.02em] text-[var(--text-primary)] sm:inline-block sm:scale-x-[1.28] sm:scale-y-[0.88] sm:text-[2.15rem] md:text-[2.35rem]">
              {title}
            </h3>
          </div>

          <p className="mt-2 text-xs text-[var(--text-secondary)] sm:text-[13px]">
            {description}
          </p>
        </div>

        <span
          className="relative z-10 flex h-11 w-11 shrink-0 items-center justify-center transition-transform duration-300 ease-out group-hover:translate-x-2.5 sm:mr-2"
          style={{ color: palette.accent }}
        >
          {expanded ? (
            <ArrowDown className="h-7 w-7" strokeWidth={2} />
          ) : (
            <ArrowRight className="h-7 w-7" strokeWidth={2} />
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

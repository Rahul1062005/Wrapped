"use client";

import {
  ArrowRight,
  Crown,
  Dices,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import type { WrappedItem } from "@/lib/types";

interface SurpriseMeModalProps {
  open: boolean;
  onClose: () => void;
  activeYear: number;
  currentYearItems: WrappedItem[];
}

type Stage = "loading" | "shuffling" | "risen" | "revealed" | "empty";

interface DeckCardState {
  item: WrappedItem;
  id: string;
  x: number;
  y: number;
  rotate: number;
  scale: number;
  zIndex: number;
}

const FAN_SLOTS = [
  { x: -64, y: 18, rotate: -24, scale: 0.94 },
  { x: -38, y: 7, rotate: -14, scale: 0.96 },
  { x: -13, y: 1, rotate: -5, scale: 0.98 },
  { x: 13, y: 1, rotate: 5, scale: 0.98 },
  { x: 38, y: 7, rotate: 14, scale: 0.96 },
  { x: 64, y: 18, rotate: 24, scale: 0.94 },
];

// Gradually decelerating shuffle intervals (fast -> noticeably slowing -> stop)
const SHUFFLE_DELAYS = [110, 120, 135, 155, 180, 215, 260, 320, 400, 500];

export function SurpriseMeModal({
  open,
  onClose,
  activeYear,
  currentYearItems,
}: SurpriseMeModalProps) {
  const [scope, setScope] = useState<"year" | "all">("all");
  const [filter, setFilter] = useState<"any" | "top-picks" | "high-rated">("any");
  const [allItems, setAllItems] = useState<WrappedItem[]>(currentYearItems);
  const [picked, setPicked] = useState<WrappedItem | null>(null);
  const [deck, setDeck] = useState<DeckCardState[]>([]);
  const [stepDuration, setStepDuration] = useState(120);
  const [stage, setStage] = useState<Stage>("loading");
  const timersRef = useRef<number[]>([]);

  useBodyScrollLock(open);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }, []);

  const getPool = useCallback(
    (
      sourceList: WrappedItem[],
      nextScope: "year" | "all",
      nextFilter: "any" | "top-picks" | "high-rated"
    ) => {
      let pool = nextScope === "year" ? currentYearItems : sourceList;
      if (nextFilter === "top-picks") pool = pool.filter((i) => i.isTopPick);
      if (nextFilter === "high-rated") pool = pool.filter((i) => (i.rating ?? 0) >= 8);
      return pool;
    },
    [currentYearItems]
  );

  const runShuffleDeal = useCallback(
    (
      sourceList: WrappedItem[],
      nextScope: "year" | "all",
      nextFilter: "any" | "top-picks" | "high-rated",
      avoidId?: string
    ) => {
      clearTimers();
      const pool = getPool(sourceList, nextScope, nextFilter);
      if (pool.length === 0) {
        setPicked(null);
        setDeck([]);
        setStage("empty");
        return;
      }

      const candidates =
        pool.length > 1 && avoidId ? pool.filter((i) => i.id !== avoidId) : pool;
      const choice = candidates[Math.floor(Math.random() * candidates.length)];

      // Create 6-card visual deck
      const baseDeck: DeckCardState[] = Array.from({ length: 6 }, (_, idx) => {
        const slot = FAN_SLOTS[idx];
        return {
          item: pool[(idx + Math.floor(Math.random() * pool.length)) % pool.length],
          id: `card-${idx}`,
          x: slot.x,
          y: slot.y,
          rotate: slot.rotate,
          scale: slot.scale,
          zIndex: idx,
        };
      });

      setPicked(choice);
      setDeck(baseDeck);
      setStepDuration(SHUFFLE_DELAYS[0]);
      setStage("shuffling");

      // Schedule decelerating riffle steps
      let elapsed = 0;
      SHUFFLE_DELAYS.forEach((delay, stepIdx) => {
        const t = window.setTimeout(() => {
          setStepDuration(delay);
          const isFinal = stepIdx === SHUFFLE_DELAYS.length - 1;
          setDeck((prev) =>
            prev.map((card, idx) => {
              if (isFinal) {
                const slot = FAN_SLOTS[idx];
                return {
                  ...card,
                  x: slot.x,
                  y: slot.y,
                  rotate: slot.rotate,
                  scale: slot.scale,
                  zIndex: idx,
                };
              }
              // Intensity naturally tapers off as shuffle slows down
              const energy = Math.max(0.2, 1 - stepIdx / SHUFFLE_DELAYS.length);
              const splitSide = (idx + stepIdx) % 2 === 0 ? -1 : 1;
              const spread = (46 + Math.random() * 54) * energy;
              return {
                ...card,
                x: splitSide * spread,
                y: (Math.random() * 24 - 18) * energy,
                rotate: (splitSide * (12 + Math.random() * 18)) * energy,
                scale: 0.94 + Math.random() * 0.08 * energy,
                zIndex: Math.floor(Math.random() * 6),
              };
            })
          );
        }, elapsed);
        timersRef.current.push(t);
        elapsed += delay;
      });

      // Pause briefly on stopped fan, then rise drawn card, then flip 3D
      const riseTimer = window.setTimeout(() => {
        setStage("risen");
      }, elapsed + 380);
      const flipTimer = window.setTimeout(() => {
        setStage("revealed");
      }, elapsed + 820);
      timersRef.current.push(riseTimer, flipTimer);
    },
    [clearTimers, getPool]
  );

  useEffect(() => {
    if (!open) {
      clearTimers();
      return;
    }
    let mounted = true;
    setStage("loading");
    fetch("/api/items?all=true")
      .then((r) => (r.ok ? r.json() : { items: currentYearItems }))
      .then((data: { items?: WrappedItem[] }) => {
        if (!mounted) return;
        const loaded =
          data.items && data.items.length > 0 ? data.items : currentYearItems;
        setAllItems(loaded);
        runShuffleDeal(loaded, scope, filter);
      })
      .catch(() => {
        if (mounted) runShuffleDeal(currentYearItems, scope, filter);
      });

    return () => {
      mounted = false;
      clearTimers();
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

  const isRevealed = stage === "revealed";
  const isShuffling = stage === "shuffling";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <div
        className="fixed inset-0 touch-none bg-black/80 backdrop-blur-sm"
        onClick={onClose}
        onWheel={(e) => e.preventDefault()}
        onTouchMove={(e) => e.preventDefault()}
      />

      <div className="relative z-10 w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-4 sm:px-6">
          <div>
            <p className="font-mono-label flex items-center gap-1.5 text-[10px] tracking-[0.2em] text-[var(--accent)] uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              SURPRISE DRAW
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

        <div className="space-y-5 p-5 sm:p-6">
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
                    runShuffleDeal(allItems, opt.id, filter);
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
                    runShuffleDeal(allItems, scope, opt.id);
                  }}
                  className={`rounded-md border px-2.5 py-1 text-[11px] font-medium transition ${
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

          {/* Animated Deck Stage */}
          {stage === "empty" ? (
            <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-[var(--border-subtle)] px-6 text-center text-xs text-[var(--text-muted)]">
              No titles match this filter yet. Switch to &ldquo;Any&rdquo; or add more titles!
            </div>
          ) : (
            <div className="relative flex min-h-[296px] flex-col items-center justify-center overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/70 py-6">
              {/* Ambient accent spotlight */}
              <div
                aria-hidden="true"
                className={`pointer-events-none absolute h-56 w-56 rounded-full blur-3xl transition-opacity duration-700 ${
                  isRevealed ? "opacity-35" : "opacity-15"
                }`}
                style={{ backgroundColor: "var(--accent)" }}
              />

              {/* Background fan deck of cards (fast -> slowing -> resting) */}
              <div
                className={`pointer-events-none absolute inset-0 flex items-center justify-center transition-all duration-500 ${
                  isRevealed
                    ? "scale-95 opacity-20 blur-[1px]"
                    : stage === "risen"
                    ? "scale-95 opacity-45"
                    : "opacity-100"
                }`}
              >
                {deck.map((card) => (
                  <div
                    key={card.id}
                    className="absolute h-48 w-32 overflow-hidden rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-2xl"
                    style={{
                      zIndex: card.zIndex,
                      transitionProperty: "transform, opacity",
                      transitionDuration: `${isRevealed ? 550 : stepDuration}ms`,
                      transitionTimingFunction: "cubic-bezier(0.22, 1, 0.36, 1)",
                      transform: `translate(${card.x * (isRevealed ? 1.5 : 1)}px, ${
                        card.y + (isRevealed ? 14 : 0)
                      }px) rotate(${card.rotate * (isRevealed ? 1.2 : 1)}deg) scale(${
                        isRevealed ? 0.88 : card.scale
                      })`,
                    }}
                  >
                    {card.item.posterUrl ? (
                      <img
                        src={card.item.posterUrl}
                        alt=""
                        className="h-full w-full object-cover opacity-85"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-[var(--bg-elevated)] to-[var(--bg-card)] p-2 text-center font-editorial text-xs text-[var(--text-muted)]">
                        {card.item.title}
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />
                  </div>
                ))}
              </div>

              {/* Drawn hero card with 3D flip */}
              {(stage === "risen" || stage === "revealed") && picked && (
                <div className="perspective-deck relative z-20 animate-deck-rise">
                  <button
                    type="button"
                    onClick={() => setStage("revealed")}
                    aria-label="Flip drawn card"
                    className="block h-[246px] w-[166px] focus:outline-none sm:h-[264px] sm:w-[178px]"
                  >
                    <div
                      className={`card-3d-inner relative h-full w-full ${
                        isRevealed ? "card-3d-flipped" : ""
                      }`}
                    >
                      {/* Card Back */}
                      <div
                        className="card-face absolute inset-0 flex flex-col items-center justify-center rounded-xl border-2 bg-gradient-to-br from-[#231d19] via-[#171310] to-[#261f1a] p-4 shadow-[0_20px_50px_rgba(0,0,0,0.65)]"
                        style={{ borderColor: "var(--accent)" }}
                      >
                        <div
                          className="flex h-12 w-12 items-center justify-center rounded-full border"
                          style={{
                            borderColor: "var(--accent)",
                            backgroundColor: "var(--accent-soft)",
                          }}
                        >
                          <Sparkles
                            className="h-6 w-6"
                            style={{ color: "var(--accent)" }}
                          />
                        </div>
                        <p className="font-mono-label mt-3 text-[10px] tracking-[0.26em] text-[var(--text-primary)] uppercase">
                          WRAPPED
                        </p>
                        <p className="mt-1 text-[9px] text-[var(--text-muted)]">
                          Revealing pick...
                        </p>
                      </div>

                      {/* Card Front */}
                      <div
                        className={`card-face card-face-front absolute inset-0 overflow-hidden rounded-xl border-2 bg-[var(--bg-card)] shadow-[0_24px_60px_rgba(0,0,0,0.75)] ${
                          picked.isTopPick ? "border-amber-400" : ""
                        }`}
                        style={
                          picked.isTopPick
                            ? { boxShadow: "0 0 32px rgba(251,191,36,0.45)" }
                            : { borderColor: "var(--accent)" }
                        }
                      >
                        {picked.posterUrl ? (
                          <img
                            src={picked.posterUrl}
                            alt={picked.title}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center p-4 text-center font-editorial text-lg text-[var(--text-primary)]">
                            {picked.title}
                          </div>
                        )}
                        {picked.isTopPick && (
                          <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-md bg-amber-400 px-1.5 py-0.5 text-[9px] font-extrabold text-black uppercase shadow">
                            <Crown className="h-3 w-3 fill-black" />
                            Pick
                          </span>
                        )}
                        {typeof picked.rating === "number" && (
                          <span className="absolute top-2 right-2 inline-flex items-center gap-0.5 rounded-md bg-black/85 px-1.5 py-0.5 text-[10px] font-bold text-amber-300">
                            <Star className="h-2.5 w-2.5 fill-amber-300" />
                            {picked.rating}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                </div>
              )}

              {/* Status caption during shuffle */}
              {isShuffling && (
                <p className="font-mono-label relative z-30 mt-52 rounded-full border border-[var(--border-subtle)] bg-black/65 px-3.5 py-1 text-[10px] tracking-[0.2em] text-[var(--accent)] uppercase backdrop-blur-xs">
                  {stepDuration >= 320 ? "Slowing down..." : "Shuffling deck..."}
                </p>
              )}
            </div>
          )}

          {/* Revealed Title Info */}
          {isRevealed && picked && (
            <div className="animate-deck-rise rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 p-4 text-center">
              <p className="font-mono-label text-[10px] tracking-[0.18em] text-[var(--accent)] uppercase">
                {picked.category} · {picked.year}
                {picked.memoryTag ? ` · ${picked.memoryTag}` : ""}
              </p>
              <h3 className="font-editorial mt-1 text-xl font-bold text-[var(--text-primary)]">
                {picked.title}
              </h3>
              <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                {picked.synopsis}
              </p>
              <Link
                href={`/title/${picked.id}`}
                onClick={onClose}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
              >
                Open Title Page
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          {/* Action button */}
          <button
            type="button"
            disabled={isShuffling || stage === "loading"}
            onClick={() => runShuffleDeal(allItems, scope, filter, picked?.id)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition disabled:opacity-50"
            style={{
              backgroundColor: "var(--accent)",
              color: "var(--accent-contrast)",
            }}
          >
            <Dices className={`h-4 w-4 ${isShuffling ? "animate-spin" : ""}`} />
            {isShuffling ? "Shuffling..." : "Shuffle & Draw Again"}
          </button>
        </div>
      </div>
    </div>
  );
}

"use client";

import {
  Ban,
  BookOpen,
  Clapperboard,
  LogOut,
  Moon,
  Repeat,
  Sun,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import {
  CATEGORIES,
  SECTIONS,
  THEME_PALETTES,
  getSectionsForCategory,
} from "@/lib/catalog";
import type {
  AppearanceMode,
  CategoryId,
  SafeUser,
  SectionKey,
  ThemePalette,
  UserPreferences,
} from "@/lib/types";

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  user: SafeUser;
  activeYear: number;
  activeCategory: CategoryId;
  onUpdateUser: (updates: {
    displayName?: string;
    preferences?: Partial<UserPreferences>;
  }) => Promise<void>;
  onLogout: () => Promise<void>;
}

export function SettingsDrawer({
  open,
  onClose,
  user,
  activeYear,
  activeCategory,
  onUpdateUser,
  onLogout,
}: SettingsDrawerProps) {
  const [nameInput, setNameInput] = useState(user.displayName);
  const [savingName, setSavingName] = useState(false);

  useEffect(() => {
    setNameInput(user.displayName);
  }, [user.displayName]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const { preferences } = user;

  function toggleCategory(catId: CategoryId) {
    const exists = preferences.visibleCategories.includes(catId);
    if (exists && preferences.visibleCategories.length <= 1) {
      return; // Always keep at least one category visible
    }
    const next = exists
      ? preferences.visibleCategories.filter((c) => c !== catId)
      : [...preferences.visibleCategories, catId];
    void onUpdateUser({ preferences: { visibleCategories: next } });
  }

  function toggleSection(sectionKey: SectionKey) {
    const exists = preferences.visibleSections.includes(sectionKey);
    if (exists && preferences.visibleSections.length <= 1) {
      return; // Always keep at least one section visible
    }
    const next = exists
      ? preferences.visibleSections.filter((s) => s !== sectionKey)
      : [...preferences.visibleSections, sectionKey];
    void onUpdateUser({ preferences: { visibleSections: next } });
  }

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed || trimmed === user.displayName) return;
    setSavingName(true);
    await onUpdateUser({ displayName: trimmed });
    setSavingName(false);
  }

  const previewSections = getSectionsForCategory(
    activeCategory,
    preferences.visibleSections
  );

  const enabledCategoryLabels = CATEGORIES.filter((c) =>
    preferences.visibleCategories.includes(c.id)
  ).map((c) => c.label);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      {/* Backdrop */}
      <div
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-xs transition-opacity"
      />

      {/* Drawer panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-[var(--border-subtle)] bg-[var(--bg-primary)] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-[var(--border-subtle)] px-6 py-5">
          <div>
            <p className="font-mono-label text-[10px] tracking-[0.22em] text-[var(--accent)] uppercase">
              SETTINGS &amp; ARCHIVE DOSSIER
            </p>
            <h2 className="font-display-wide mt-1 text-lg font-bold tracking-tight text-[var(--text-primary)]">
              Preferences &amp; Rules
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-2 text-[var(--text-secondary)] transition hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-6 py-5">
          {/* Display Name */}
          <form onSubmit={handleSaveName}>
            <label className="font-mono-label mb-2 block text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
              WHAT WE CALL YOU
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={40}
                className="flex-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
              <button
                type="submit"
                disabled={
                  savingName ||
                  !nameInput.trim() ||
                  nameInput.trim() === user.displayName
                }
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] disabled:opacity-40"
              >
                {savingName ? "Saving" : "Save"}
              </button>
            </div>
          </form>

          {/* Appearance Mode */}
          <div>
            <p className="font-mono-label mb-2.5 text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
              APPEARANCE MODE
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {(
                [
                  { id: "dark", label: "Dark Mode", icon: Moon },
                  { id: "light", label: "Light Mode", icon: Sun },
                ] as { id: AppearanceMode; label: string; icon: typeof Moon }[]
              ).map(({ id, label, icon: Icon }) => {
                const active = preferences.appearance === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() =>
                      void onUpdateUser({ preferences: { appearance: id } })
                    }
                    className={`flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-medium transition ${
                      active
                        ? "border-transparent"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]"
                    }`}
                    style={
                      active
                        ? {
                            backgroundColor: "var(--accent)",
                            color: "var(--accent-contrast)",
                          }
                        : undefined
                    }
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Background Color */}
          <div>
            <p className="font-mono-label mb-2.5 text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
              BACKGROUND COLOR
            </p>
            <div className="grid grid-cols-2 gap-2.5">
              {THEME_PALETTES.map((palette) => {
                const active = preferences.palette === palette.id;
                return (
                  <button
                    key={palette.id}
                    type="button"
                    onClick={() =>
                      void onUpdateUser({
                        preferences: { palette: palette.id as ThemePalette },
                      })
                    }
                    className={`flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-left text-xs transition ${
                      active
                        ? "border-[var(--accent)] bg-[var(--bg-elevated)] text-[var(--text-primary)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-elevated)]/60 text-[var(--text-secondary)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <span
                      className="h-3.5 w-3.5 shrink-0 rounded-sm border border-white/20"
                      style={{ backgroundColor: palette.swatch }}
                    />
                    <span className="truncate font-medium">
                      {palette.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Screen Categories Toggle */}
          <div>
            <p className="font-mono-label mb-1 text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
              CATEGORIES ON MAIN SCREEN
            </p>
            <p className="mb-2.5 text-[11px] text-[var(--text-secondary)]">
              Choose which tabs appear on your Wrapped dashboard.
            </p>
            <div className="space-y-2">
              {CATEGORIES.map((cat) => {
                const enabled = preferences.visibleCategories.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.id)}
                    className="flex w-full items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-left transition hover:border-[var(--border-strong)]"
                  >
                    <span className="text-xs font-medium text-[var(--text-primary)]">
                      {cat.label}
                    </span>
                    <span
                      className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition ${
                        enabled ? "" : "bg-[var(--border-strong)]"
                      }`}
                      style={
                        enabled
                          ? { backgroundColor: "var(--accent)" }
                          : undefined
                      }
                    >
                      <span
                        className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${
                          enabled ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Main Screen Sections Toggle */}
          <div>
            <p className="font-mono-label mb-1 text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
              SECTIONS TO SHOW
            </p>
            <p className="mb-2.5 text-[11px] text-[var(--text-secondary)]">
              Pick which curated lists appear inside your categories.
            </p>
            <div className="space-y-2">
              {SECTIONS.map((sec) => {
                const enabled = preferences.visibleSections.includes(sec.key);
                return (
                  <button
                    key={sec.key}
                    type="button"
                    onClick={() => toggleSection(sec.key)}
                    className="flex w-full items-center justify-between rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-left transition hover:border-[var(--border-strong)]"
                  >
                    <div>
                      <span className="block text-xs font-medium text-[var(--text-primary)]">
                        {sec.getTitle(activeYear)}
                      </span>
                      {sec.categories && (
                        <span className="text-[10px] text-[var(--text-muted)]">
                          Movies only
                        </span>
                      )}
                    </div>
                    <span
                      className={`inline-flex h-5 w-9 items-center rounded-full p-0.5 transition ${
                        enabled ? "" : "bg-[var(--border-strong)]"
                      }`}
                      style={
                        enabled
                          ? { backgroundColor: "var(--accent)" }
                          : undefined
                      }
                    >
                      <span
                        className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${
                          enabled ? "translate-x-4" : "translate-x-0"
                        }`}
                      />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Archive Summary */}
          <div className="flex items-start gap-3 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3.5">
            <BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
            <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
              A personal archive tracking your watches and playthroughs across{" "}
              <span className="font-semibold text-[var(--text-primary)]">
                {enabledCategoryLabels.join(", ")}
              </span>{" "}
              throughout {activeYear}.
            </p>
          </div>

          {/* Rewatches & Replays Rule */}
          <div>
            <p className="font-mono-label mb-2 text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
              ARCHIVE RULES
            </p>
            <button
              type="button"
              onClick={() =>
                void onUpdateUser({
                  preferences: {
                    noRewatchesRule: !preferences.noRewatchesRule,
                  },
                })
              }
              className="w-full rounded-lg border border-[var(--border-subtle)] border-l-2 bg-[var(--bg-elevated)] p-3.5 text-left transition hover:border-[var(--border-strong)]"
              style={{
                borderLeftColor: "var(--accent)",
              }}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  {preferences.noRewatchesRule ? (
                    <Ban className="h-3.5 w-3.5 text-[var(--accent)]" />
                  ) : (
                    <Repeat className="h-3.5 w-3.5 text-[var(--accent)]" />
                  )}
                  <span className="text-xs font-semibold text-[var(--text-primary)]">
                    Include Rewatches &amp; Replays
                  </span>
                </div>
                <span
                  className={`inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition ${
                    !preferences.noRewatchesRule
                      ? ""
                      : "bg-[var(--border-strong)]"
                  }`}
                  style={
                    !preferences.noRewatchesRule
                      ? { backgroundColor: "var(--accent)" }
                      : undefined
                  }
                >
                  <span
                    className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${
                      !preferences.noRewatchesRule
                        ? "translate-x-4"
                        : "translate-x-0"
                    }`}
                  />
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
                {preferences.noRewatchesRule
                  ? `Strict first-time rule is active — rewatched movies, series, anime, and replayed games are excluded from your ${activeYear} Wrapped.`
                  : `Enabled — rewatched movies, series, K-Dramas, anime, and replayed games are allowed in your ${activeYear} Wrapped.`}
              </p>
            </button>
          </div>

          {/* How sections are listed */}
          <div>
            <div className="mb-2.5 flex items-center gap-2">
              <Clapperboard className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              <p className="font-mono-label text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                HOW SECTIONS ARE LISTED
              </p>
            </div>
            <div className="space-y-2">
              {previewSections.map((sec) => {
                const accentHex =
                  sec.color === "blue"
                    ? "#38a3e0"
                    : sec.color === "emerald"
                    ? "#28c281"
                    : sec.color === "amber"
                    ? "#eab308"
                    : "#e0526d";

                return (
                  <div
                    key={sec.key}
                    className="rounded-lg border border-[var(--border-subtle)] border-l-2 bg-[var(--bg-elevated)] px-3.5 py-2.5"
                    style={{ borderLeftColor: accentHex }}
                  >
                    <p
                      className="font-mono-label text-[11px] font-semibold"
                      style={{ color: accentHex }}
                    >
                      {sec.number}{" "}
                      <span className="ml-1.5 font-sans text-xs text-[var(--text-primary)]">
                        {sec.getTitle(activeYear)}
                      </span>
                    </p>
                    <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                      {sec.getDescription(activeYear, activeCategory)}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[var(--border-subtle)] px-6 py-4">
          <button
            type="button"
            onClick={() => void onLogout()}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-medium text-[var(--text-secondary)] transition hover:border-rose-500/40 hover:text-rose-400"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign Out
          </button>
          <span className="text-[11px] text-[var(--text-muted)]">
            {user.displayName}&apos;s {activeYear} Wrapped
          </span>
        </div>
      </aside>
    </div>
  );
}

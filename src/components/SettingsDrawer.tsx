"use client";

import {
  Ban,
  BookOpen,
  Clapperboard,
  Download,
  LogOut,
  Moon,
  Pencil,
  Plus,
  Repeat,
  RotateCcw,
  Sun,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import {
  CATEGORIES,
  SECTIONS,
  SECTION_COLORS,
  THEME_PALETTES,
  getSectionColorHex,
  getSectionsForCategory,
} from "@/lib/catalog";
import type {
  AppearanceMode,
  CategoryId,
  CustomSectionDefinition,
  SafeUser,
  SectionColor,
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
    handle?: string;
    bio?: string | null;
    isPublic?: boolean;
    preferences?: Partial<UserPreferences>;
  }) => Promise<string | null | void>;
  onLogout: () => Promise<void>;
  onDataImported?: () => Promise<void>;
}

export function SettingsDrawer({
  open,
  onClose,
  user,
  activeYear,
  activeCategory,
  onUpdateUser,
  onLogout,
  onDataImported,
}: SettingsDrawerProps) {
  const [nameInput, setNameInput] = useState(user.displayName);
  const [handleInput, setHandleInput] = useState(user.handle);
  const [bioInput, setBioInput] = useState(user.bio ?? "");
  const [profileMsg, setProfileMsg] = useState<string | null>(null);
  const [savingName, setSavingName] = useState(false);

  // Rename default section state
  const [editingSectionKey, setEditingSectionKey] = useState<string | null>(null);
  const [renameTitle, setRenameTitle] = useState("");
  const [renameDesc, setRenameDesc] = useState("");

  // Create custom section state
  const [newSecOpen, setNewSecOpen] = useState(false);
  const [newSecTitle, setNewSecTitle] = useState("");
  const [newSecDesc, setNewSecDesc] = useState("");
  const [newSecColor, setNewSecColor] = useState<SectionColor>("violet");
  const [newSecScope, setNewSecScope] = useState<"all" | CategoryId>("all");

  // Import/Export state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importMode, setImportMode] = useState<"json" | "letterboxd">("json");
  const [importing, setImporting] = useState(false);
  const [importMessage, setImportMessage] = useState<string | null>(null);

  useBodyScrollLock(open);

  useEffect(() => {
    setNameInput(user.displayName);
    setHandleInput(user.handle);
    setBioInput(user.bio ?? "");
  }, [user.displayName, user.handle, user.bio]);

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
  const customSections = preferences.customSections ?? [];
  const sectionOverrides = preferences.sectionOverrides ?? {};

  function toggleCategory(catId: CategoryId) {
    const exists = preferences.visibleCategories.includes(catId);
    if (exists && preferences.visibleCategories.length <= 1) return;
    const next = exists
      ? preferences.visibleCategories.filter((c) => c !== catId)
      : [...preferences.visibleCategories, catId];
    void onUpdateUser({ preferences: { visibleCategories: next } });
  }

  function toggleSection(sectionKey: SectionKey) {
    const exists = preferences.visibleSections.includes(sectionKey);
    if (exists && preferences.visibleSections.length <= 1) return;
    const next = exists
      ? preferences.visibleSections.filter((s) => s !== sectionKey)
      : [...preferences.visibleSections, sectionKey];
    void onUpdateUser({ preferences: { visibleSections: next } });
  }

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) return;
    setSavingName(true);
    setProfileMsg(null);
    const err = await onUpdateUser({
      displayName: trimmed,
      handle: handleInput.trim(),
      bio: bioInput.trim(),
    });
    if (err) {
      setProfileMsg(err);
    } else {
      setProfileMsg("Profile saved!");
      setTimeout(() => setProfileMsg(null), 2000);
    }
    setSavingName(false);
  }

  function startRenameSection(key: string, currentTitle: string, currentDesc: string) {
    setEditingSectionKey(key);
    setRenameTitle(currentTitle);
    setRenameDesc(currentDesc);
  }

  async function handleSaveRename(e: React.FormEvent) {
    e.preventDefault();
    if (!editingSectionKey || !renameTitle.trim()) return;
    const isCustom = customSections.some((cs) => cs.key === editingSectionKey);
    if (isCustom) {
      const next = customSections.map((cs) =>
        cs.key === editingSectionKey
          ? { ...cs, title: renameTitle.trim(), description: renameDesc.trim() }
          : cs
      );
      await onUpdateUser({ preferences: { customSections: next } });
    } else {
      const next = {
        ...sectionOverrides,
        [editingSectionKey]: {
          ...sectionOverrides[editingSectionKey],
          title: renameTitle.trim(),
          description: renameDesc.trim() || undefined,
        },
      };
      await onUpdateUser({ preferences: { sectionOverrides: next } });
    }
    setEditingSectionKey(null);
  }

  async function handleResetSection(key: string) {
    const next = { ...sectionOverrides };
    delete next[key];
    await onUpdateUser({ preferences: { sectionOverrides: next } });
    setEditingSectionKey(null);
  }

  async function handleCreateCustomSection(e: React.FormEvent) {
    e.preventDefault();
    const title = newSecTitle.trim();
    if (!title) return;
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 24);
    const key = `custom-${slug || "list"}-${Date.now().toString(36).slice(-4)}`;
    const created: CustomSectionDefinition = {
      key,
      title,
      description: newSecDesc.trim() || "Custom curated list.",
      color: newSecColor,
      categories: newSecScope === "all" ? undefined : [newSecScope],
    };
    await onUpdateUser({
      preferences: { customSections: [...customSections, created] },
    });
    setNewSecTitle("");
    setNewSecDesc("");
    setNewSecColor("violet");
    setNewSecScope("all");
    setNewSecOpen(false);
  }

  async function handleDeleteCustomSection(key: string) {
    const next = customSections.filter((cs) => cs.key !== key);
    await onUpdateUser({ preferences: { customSections: next } });
  }

  async function handleFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setImporting(true);
    setImportMessage(null);
    try {
      const content = await file.text();
      const res = await fetch("/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          format: importMode,
          content,
          defaultYear: activeYear,
        }),
      });
      const data = (await res.json()) as {
        importedCount?: number;
        yearsAdded?: number[];
        error?: string;
      };
      if (!res.ok) {
        setImportMessage(data.error || "Import failed.");
        return;
      }
      const count = data.importedCount ?? 0;
      setImportMessage(
        count > 0
          ? `Imported ${count} new title${count === 1 ? "" : "s"}!`
          : "No new titles found (duplicates skipped)."
      );
      if (onDataImported) await onDataImported();
    } catch {
      setImportMessage("Could not read file. Try again.");
    } finally {
      setImporting(false);
    }
  }

  const previewSections = getSectionsForCategory(
    activeCategory,
    preferences.visibleSections,
    sectionOverrides,
    customSections
  );

  const enabledCategoryLabels = CATEGORIES.filter((c) =>
    preferences.visibleCategories.includes(c.id)
  ).map((c) => c.label);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        onClick={onClose}
        onWheel={(e) => e.preventDefault()}
        onTouchMove={(e) => e.preventDefault()}
        className="fixed inset-0 touch-none bg-black/60 backdrop-blur-xs transition-opacity"
      />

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
        <div className="no-scrollbar flex-1 space-y-6 overflow-y-auto overscroll-contain px-6 py-5">
          {/* Quick link to full Profile, Friends & Messages page */}
          <Link
            href="/profile"
            onClick={onClose}
            className="flex items-center justify-between gap-3 rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)]/35 px-4 py-3 transition hover:border-[var(--accent)]"
          >
            <div className="flex items-center gap-3">
              <span
                className="font-editorial flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg text-sm font-bold"
                style={{
                  backgroundColor: "var(--accent)",
                  color: "var(--accent-contrast)",
                }}
              >
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.displayName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  user.displayName.slice(0, 1).toUpperCase()
                )}
              </span>
              <div>
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  {user.displayName} <span className="font-normal text-[var(--accent)]">@{user.handle}</span>
                </p>
                <p className="text-[10px] text-[var(--text-secondary)]">
                  Open Profile, Friends &amp; Messages
                </p>
              </div>
            </div>
            <span className="text-xs font-semibold text-[var(--accent)]">→</span>
          </Link>

          {/* Profile: Name, @handle, Bio */}
          <form onSubmit={handleSaveName} className="space-y-3">
            <div>
              <label className="font-mono-label mb-1.5 block text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                WHAT WE CALL YOU
              </label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                maxLength={40}
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div>
              <label className="font-mono-label mb-1.5 block text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                PUBLIC @HANDLE
              </label>
              <div className="flex items-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 focus-within:border-[var(--accent)]">
                <span className="text-xs text-[var(--text-muted)]">@</span>
                <input
                  type="text"
                  value={handleInput}
                  onChange={(e) => setHandleInput(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))}
                  maxLength={24}
                  className="w-full bg-transparent py-2 pl-1 text-xs text-[var(--text-primary)] focus:outline-none"
                />
              </div>
              <p className="mt-1 text-[10px] text-[var(--text-muted)]">
                Your profile link: /u/{handleInput || user.handle}
              </p>
            </div>

            <div>
              <label className="font-mono-label mb-1.5 block text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                SHORT BIO
              </label>
              <input
                type="text"
                value={bioInput}
                onChange={(e) => setBioInput(e.target.value)}
                maxLength={120}
                placeholder="e.g. Sci-fi movies, peak anime & Souls games."
                className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] text-[var(--accent)]">
                {profileMsg ?? ""}
              </span>
              <button
                type="submit"
                disabled={savingName || !nameInput.trim()}
                className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] disabled:opacity-40"
              >
                {savingName ? "Saving..." : "Save Profile"}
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
                    <span className="truncate font-medium">{palette.label}</span>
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
                      style={enabled ? { backgroundColor: "var(--accent)" } : undefined}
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

          {/* Sections Toggle & Rename */}
          <div>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <div>
                <p className="font-mono-label text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
                  SECTIONS &amp; CUSTOM LISTS
                </p>
                <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">
                  Toggle, rename, or create your own sections.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setNewSecOpen((v) => !v)}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--accent)] transition hover:border-[var(--accent)]"
              >
                <Plus className="h-3.5 w-3.5" />
                New
              </button>
            </div>

            {newSecOpen && (
              <form
                onSubmit={handleCreateCustomSection}
                className="mb-3 space-y-2.5 rounded-xl border border-[var(--accent)]/40 bg-[var(--bg-elevated)] p-3.5"
              >
                <input
                  type="text"
                  required
                  value={newSecTitle}
                  onChange={(e) => setNewSecTitle(e.target.value)}
                  placeholder="Section name (e.g. Comfort Rewatches)"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
                <input
                  type="text"
                  value={newSecDesc}
                  onChange={(e) => setNewSecDesc(e.target.value)}
                  placeholder="Short description (optional)"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {SECTION_COLORS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setNewSecColor(c.id)}
                        title={c.label}
                        className={`h-5 w-5 rounded-full border-2 transition ${
                          newSecColor === c.id ? "scale-110 border-white" : "border-transparent"
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                  <select
                    value={newSecScope}
                    onChange={(e) => setNewSecScope(e.target.value as "all" | CategoryId)}
                    className="rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2 py-1 text-[11px] text-[var(--text-primary)] focus:outline-none"
                  >
                    <option value="all">All Categories</option>
                    {CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label} only
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setNewSecOpen(false)}
                    className="rounded-md border border-[var(--border-subtle)] px-2.5 py-1 text-[11px] text-[var(--text-secondary)]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="rounded-md px-3 py-1 text-[11px] font-semibold"
                    style={{
                      backgroundColor: "var(--accent)",
                      color: "var(--accent-contrast)",
                    }}
                  >
                    Create Section
                  </button>
                </div>
              </form>
            )}

            <div className="space-y-2">
              {SECTIONS.map((sec) => {
                const enabled = preferences.visibleSections.includes(sec.key);
                const ov = sectionOverrides[sec.key];
                const displayTitle = ov?.title?.trim() || sec.getTitle(activeYear);
                const displayDesc =
                  ov?.description?.trim() || sec.getDescription(activeYear, activeCategory);
                const isEditing = editingSectionKey === sec.key;

                return (
                  <div
                    key={sec.key}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-medium text-[var(--text-primary)]">
                          {displayTitle}
                        </span>
                        {sec.categories && (
                          <span className="text-[10px] text-[var(--text-muted)]">
                            Movies only
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        aria-label={`Rename ${displayTitle}`}
                        onClick={() => startRenameSection(sec.key, displayTitle, displayDesc)}
                        className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleSection(sec.key)}
                        className={`inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition ${
                          enabled ? "" : "bg-[var(--border-strong)]"
                        }`}
                        style={enabled ? { backgroundColor: "var(--accent)" } : undefined}
                      >
                        <span
                          className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${
                            enabled ? "translate-x-4" : "translate-x-0"
                          }`}
                        />
                      </button>
                    </div>

                    {isEditing && (
                      <form onSubmit={handleSaveRename} className="mt-2.5 space-y-2 border-t border-[var(--border-subtle)] pt-2.5">
                        <input
                          type="text"
                          required
                          value={renameTitle}
                          onChange={(e) => setRenameTitle(e.target.value)}
                          className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={renameDesc}
                          onChange={(e) => setRenameDesc(e.target.value)}
                          placeholder="Description"
                          className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                        />
                        <div className="flex items-center justify-between gap-2">
                          {ov ? (
                            <button
                              type="button"
                              onClick={() => void handleResetSection(sec.key)}
                              className="inline-flex items-center gap-1 text-[10px] text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Reset
                            </button>
                          ) : (
                            <span />
                          )}
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={() => setEditingSectionKey(null)}
                              className="rounded border border-[var(--border-subtle)] px-2 py-1 text-[10px] text-[var(--text-secondary)]"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              className="rounded px-2.5 py-1 text-[10px] font-semibold"
                              style={{
                                backgroundColor: "var(--accent)",
                                color: "var(--accent-contrast)",
                              }}
                            >
                              Save
                            </button>
                          </div>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })}

              {/* Custom Sections list */}
              {customSections.map((cs) => {
                const isEditing = editingSectionKey === cs.key;
                const hex = getSectionColorHex(cs.color);
                return (
                  <div
                    key={cs.key}
                    className="rounded-lg border border-[var(--border-subtle)] border-l-2 bg-[var(--bg-elevated)] px-3.5 py-2.5"
                    style={{ borderLeftColor: hex }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <span className="block truncate text-xs font-medium text-[var(--text-primary)]">
                          {cs.title}
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)]">
                          Custom{cs.categories?.length ? ` · ${cs.categories.join(", ")}` : " · All categories"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => startRenameSection(cs.key, cs.title, cs.description)}
                        className="rounded p-1 text-[var(--text-muted)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteCustomSection(cs.key)}
                        aria-label={`Delete ${cs.title}`}
                        className="rounded p-1 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-400"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>

                    {isEditing && (
                      <form onSubmit={handleSaveRename} className="mt-2.5 space-y-2 border-t border-[var(--border-subtle)] pt-2.5">
                        <input
                          type="text"
                          required
                          value={renameTitle}
                          onChange={(e) => setRenameTitle(e.target.value)}
                          className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={renameDesc}
                          onChange={(e) => setRenameDesc(e.target.value)}
                          className="w-full rounded-md border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                        />
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditingSectionKey(null)}
                            className="rounded border border-[var(--border-subtle)] px-2 py-1 text-[10px] text-[var(--text-secondary)]"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            className="rounded px-2.5 py-1 text-[10px] font-semibold"
                            style={{
                              backgroundColor: "var(--accent)",
                              color: "var(--accent-contrast)",
                            }}
                          >
                            Save
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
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
              style={{ borderLeftColor: "var(--accent)" }}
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
                    !preferences.noRewatchesRule ? "" : "bg-[var(--border-strong)]"
                  }`}
                  style={
                    !preferences.noRewatchesRule
                      ? { backgroundColor: "var(--accent)" }
                      : undefined
                  }
                >
                  <span
                    className={`h-4 w-4 rounded-full bg-white shadow transition-transform ${
                      !preferences.noRewatchesRule ? "translate-x-4" : "translate-x-0"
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

          {/* Save & Import Your List */}
          <div className="space-y-2.5">
            <p className="font-mono-label text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase">
              SAVE &amp; IMPORT
            </p>
            <p className="text-[11px] text-[var(--text-secondary)]">
              Download a copy of your list, or bring movies back in anytime.
            </p>
            <div className="grid grid-cols-2 gap-2">
              <a
                href="/api/export?format=json"
                className="inline-flex flex-col items-center justify-center gap-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-center transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
                  <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Save Backup
                </span>
                <span className="text-[10px] text-[var(--text-muted)]">
                  Restore later
                </span>
              </a>
              <a
                href="/api/export?format=csv"
                className="inline-flex flex-col items-center justify-center gap-0.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3 py-2.5 text-center transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-primary)]">
                  <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
                  Download Sheet
                </span>
                <span className="text-[10px] text-[var(--text-muted)]">
                  Opens in Excel
                </span>
              </a>
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-3">
              <div className="mb-1.5 flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setImportMode("json")}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    importMode === "json"
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                  }`}
                >
                  Restore Backup
                </button>
                <button
                  type="button"
                  onClick={() => setImportMode("letterboxd")}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    importMode === "letterboxd"
                      ? "bg-[var(--accent-soft)] text-[var(--accent)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text-secondary)]"
                  }`}
                >
                  From Letterboxd
                </button>
              </div>
              <p className="mb-2.5 text-[10px] text-[var(--text-muted)]">
                {importMode === "json"
                  ? "Pick a backup file you saved earlier to bring your list back."
                  : "Upload the movie list file exported from your Letterboxd account."}
              </p>
              <input
                ref={fileInputRef}
                type="file"
                accept={importMode === "json" ? ".json,application/json" : ".csv,text/csv"}
                className="hidden"
                onChange={(e) => void handleFileSelected(e)}
              />
              <button
                type="button"
                disabled={importing}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[var(--border-strong)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--text-primary)] disabled:opacity-50"
              >
                <Upload className="h-3.5 w-3.5" />
                {importing
                  ? "Adding your titles..."
                  : importMode === "json"
                  ? "Choose Backup File"
                  : "Choose Movie List"}
              </button>
              {importMessage && (
                <p className="mt-2 text-[11px] text-[var(--accent)]">
                  {importMessage}
                </p>
              )}
            </div>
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
                const accentHex = getSectionColorHex(sec.color);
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

"use client";

import {
  Check,
  Copy,
  ExternalLink,
  Link2,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import type { ShareLink } from "@/lib/types";

interface ShareModalProps {
  open: boolean;
  onClose: () => void;
  displayName: string;
  year: number;
}

export function ShareModal({
  open,
  onClose,
  displayName,
  year,
}: ShareModalProps) {
  const [share, setShare] = useState<ShareLink | null>(null);
  const [loading, setLoading] = useState(false);
  const [acting, setActing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setError(null);
    setCopied(false);

    fetch(`/api/share?year=${year}`)
      .then(async (res) => {
        if (!res.ok) throw new Error("Failed to load share status");
        return (await res.json()) as { share?: ShareLink | null };
      })
      .then((data) => {
        if (active) setShare(data.share ?? null);
      })
      .catch(() => {
        if (active) setError("Could not load share link status.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [open, year]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const shareUrl =
    share && typeof window !== "undefined"
      ? `${window.location.origin}/share/${share.token}`
      : "";

  async function handleCreate() {
    setActing(true);
    setError(null);
    try {
      const res = await fetch("/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year }),
      });
      const data = (await res.json()) as {
        share?: ShareLink;
        error?: string;
      };
      if (!res.ok || !data.share) {
        setError(data.error || "Could not create share link.");
        return;
      }
      setShare(data.share);
    } catch {
      setError("Could not create share link.");
    } finally {
      setActing(false);
    }
  }

  async function handleRevoke() {
    setActing(true);
    setError(null);
    setCopied(false);
    try {
      const res = await fetch(`/api/share?year=${year}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        setError("Could not revoke share link.");
        return;
      }
      setShare(null);
    } catch {
      setError("Could not revoke share link.");
    } finally {
      setActing(false);
    }
  }

  async function handleCopy() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy link. Copy it manually from the box.");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
      <div
        className="fixed inset-0 touch-none bg-black/70 backdrop-blur-xs"
        onClick={onClose}
        onWheel={(e) => e.preventDefault()}
        onTouchMove={(e) => e.preventDefault()}
      />

      <div className="relative z-10 w-full max-w-md overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-[var(--border-subtle)] px-5 py-4 sm:px-6">
          <div>
            <p className="font-mono-label text-[10px] tracking-[0.2em] text-[var(--accent)] uppercase">
              READ-ONLY LINK · {year}
            </p>
            <h2 className="font-display-wide mt-1 text-base font-bold text-[var(--text-primary)]">
              Share Your Wrapped
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share dialog"
            className="rounded-lg p-1.5 text-[var(--text-muted)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            Anyone with this link can browse a read-only view of{" "}
            <strong className="text-[var(--text-primary)]">
              {displayName}&apos;s {year} Wrapped
            </strong>{" "}
            with your theme and personal notes. Your email/phone and editing
            controls are never shared.
          </p>

          {error && <p className="text-xs text-rose-400">{error}</p>}

          {loading ? (
            <div className="flex items-center justify-center py-6 text-xs text-[var(--text-muted)]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin text-[var(--accent)]" />
              Checking link status...
            </div>
          ) : share ? (
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-2">
                <input
                  type="text"
                  readOnly
                  value={shareUrl}
                  onFocus={(e) => e.currentTarget.select()}
                  className="min-w-0 flex-1 bg-transparent px-2 text-xs text-[var(--text-primary)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition"
                  style={{
                    backgroundColor: "var(--accent)",
                    color: "var(--accent-contrast)",
                  }}
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <a
                  href={`/share/${share.token}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  Open Preview
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>

                <button
                  type="button"
                  disabled={acting}
                  onClick={() => void handleRevoke()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-xs font-medium text-[var(--text-secondary)] transition hover:border-rose-500/40 hover:text-rose-400 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {acting ? "Revoking..." : "Revoke Link"}
                </button>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={acting}
              onClick={() => void handleCreate()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition disabled:opacity-50"
              style={{
                backgroundColor: "var(--accent)",
                color: "var(--accent-contrast)",
              }}
            >
              {acting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Link2 className="h-4 w-4" />
              )}
              {acting ? "Creating link..." : `Create ${year} Share Link`}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

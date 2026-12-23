"use client";

import { useEffect, useMemo } from "react";

export default function DesktopAuthHandoffPage() {
  const deepLink = useMemo(() => {
    if (typeof window === "undefined") return null;
    const token = new URLSearchParams(window.location.search).get("token");
    if (!token) return null;
    return `wrapped://auth?token=${encodeURIComponent(token)}`;
  }, []);

  useEffect(() => {
    if (!deepLink) return;
    const timer = window.setTimeout(() => {
      window.location.href = deepLink;
    }, 150);
    return () => window.clearTimeout(timer);
  }, [deepLink]);

  return (
    <div className="flex min-h-screen items-center justify-center px-5">
      <div className="w-full max-w-sm rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-7 text-center shadow-2xl">
        <div
          className="font-editorial mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-strong)] text-3xl font-bold"
          style={{
            backgroundColor: "var(--accent-soft)",
            color: "var(--accent)",
          }}
        >
          W
        </div>
        <h1 className="font-display-wide mt-5 text-lg font-bold text-[var(--text-primary)]">
          Signed in!
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
          {deepLink
            ? "Returning you to the Wrapped desktop app. If it doesn't open automatically, click the button below."
            : "Missing sign-in token. Please try signing in again from the Wrapped app."}
        </p>

        {deepLink && (
          <a
            href={deepLink}
            className="mt-5 inline-flex h-10 w-full items-center justify-center rounded-xl text-xs font-semibold transition hover:opacity-90"
            style={{
              backgroundColor: "var(--accent)",
              color: "var(--accent-contrast)",
            }}
          >
            Open Wrapped App
          </a>
        )}
        <p className="mt-4 text-[10px] text-[var(--text-muted)]">
          You can close this browser tab once Wrapped opens.
        </p>
      </div>
    </div>
  );
}

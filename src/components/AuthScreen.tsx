"use client";

import { Eye, EyeOff, Film, Gamepad2, Sparkles, Tv } from "lucide-react";
import { useState } from "react";
import type { SafeUser } from "@/lib/types";
import { DotMatrix } from "./DotMatrix";

interface AuthScreenProps {
  onSuccess: (user: SafeUser) => void;
}

export function AuthScreen({ onSuccess }: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [displayName, setDisplayName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint =
        mode === "signup" ? "/api/auth/signup" : "/api/auth/login";
      const payload =
        mode === "signup"
          ? { displayName, identifier, password }
          : { identifier, password };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as { user?: SafeUser; error?: string };

      if (!res.ok || !data.user) {
        setError(data.error || "Something went wrong. Please try again.");
        setLoading(false);
        return;
      }

      onSuccess(data.user);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col justify-between px-5 py-8 sm:px-8 md:px-12">
      {/* Top minimal archive header */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between border-b border-[var(--border-subtle)] pb-4">
        <div className="font-mono-label flex items-center gap-2 text-[11px] tracking-[0.22em] text-[var(--text-secondary)] uppercase">
          <span
            className="inline-block h-2 w-2 rounded-full"
            style={{ backgroundColor: "var(--accent)" }}
          />
          WRAPPED · PERSONAL ARCHIVE
        </div>
        <span className="font-mono-label hidden text-[11px] tracking-[0.18em] text-[var(--text-muted)] uppercase sm:inline">
          YEAR-IN-REVIEW EDITION
        </span>
      </header>

      {/* Main content */}
      <main className="relative mx-auto my-auto grid w-full max-w-6xl items-center gap-10 py-10 lg:grid-cols-12 lg:gap-12">
        {/* Left editorial pitch */}
        <div className="relative lg:col-span-7">
          <DotMatrix className="absolute -top-6 right-4 hidden lg:grid" />

          <p className="font-mono-label mb-4 text-[11px] tracking-[0.24em] text-[var(--accent)] uppercase">
            CURATE YOUR YEAR
          </p>

          <h1 className="font-editorial text-4xl leading-[1.06] tracking-tight text-[var(--text-primary)] sm:text-6xl lg:text-[4.25rem]">
            Every Year Deserves
            <br />
            Its Own{" "}
            <span className="italic" style={{ color: "var(--accent)" }}>
              Wrapped
            </span>
          </h1>

          <p className="mt-5 max-w-xl text-sm leading-relaxed text-[var(--text-secondary)] sm:text-base">
            Track your first-time watches and playthroughs across{" "}
            <span className="text-[var(--text-primary)]">
              Movies, Series, K-Dramas, Anime, and Games
            </span>
            . Build a personal, year-by-year archive tailored completely to you.
          </p>

          <div className="mt-8 grid max-w-lg grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { icon: Film, label: "Movies" },
              { icon: Tv, label: "Series & K-Drama" },
              { icon: Sparkles, label: "Anime" },
              { icon: Gamepad2, label: "Games" },
            ].map(({ icon: Icon, label }) => (
              <div
                key={label}
                className="flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-3 py-2.5 text-xs text-[var(--text-secondary)]"
              >
                <Icon className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
                <span className="truncate">{label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right auth card */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/95 p-6 shadow-2xl backdrop-blur sm:p-8">
            {/* Mode Switcher */}
            <div className="mb-6 grid grid-cols-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={`rounded-md py-2 text-xs font-semibold tracking-wide transition ${
                  mode === "login"
                    ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                }}
                className={`rounded-md py-2 text-xs font-semibold tracking-wide transition ${
                  mode === "signup"
                    ? "bg-[var(--accent)] text-[var(--accent-contrast)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                Create Account
              </button>
            </div>

            <div className="mb-5">
              <h2 className="font-display-wide text-lg font-bold tracking-tight text-[var(--text-primary)]">
                {mode === "signup" ? "Start Your Archive" : "Welcome Back"}
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {mode === "signup"
                  ? "Sign up with your email or phone number — no OTP required."
                  : "Sign in with your email or phone number to open your Wrapped."}
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === "signup" && (
                <div>
                  <label
                    htmlFor="displayName"
                    className="font-mono-label mb-1.5 block text-[11px] tracking-[0.16em] text-[var(--text-secondary)] uppercase"
                  >
                    What should we call you?
                  </label>
                  <input
                    id="displayName"
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Rahul"
                    autoComplete="name"
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="identifier"
                  className="font-mono-label mb-1.5 block text-[11px] tracking-[0.16em] text-[var(--text-secondary)] uppercase"
                >
                  Email or Phone Number
                </label>
                <input
                  id="identifier"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="you@example.com or +91 98765 43210"
                  autoComplete="username"
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="font-mono-label mb-1.5 block text-[11px] tracking-[0.16em] text-[var(--text-secondary)] uppercase"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    autoComplete={
                      mode === "signup" ? "new-password" : "current-password"
                    }
                    className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] py-2.5 pr-10 pl-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              {error && (
                <div className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg px-4 py-3 text-sm font-semibold transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
                style={{
                  backgroundColor: "var(--accent)",
                  color: "var(--accent-contrast)",
                }}
              >
                {loading
                  ? mode === "signup"
                    ? "Creating your archive..."
                    : "Signing in..."
                  : mode === "signup"
                  ? "Create My Wrapped"
                  : "Enter My Wrapped"}
              </button>
            </form>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="mx-auto flex w-full max-w-6xl items-center justify-between border-t border-[var(--border-subtle)] pt-4 text-[11px] text-[var(--text-muted)]">
        <span>Wrapped · Personal Media Archive</span>
        <span>Phase 1 · Accounts &amp; Custom Themes</span>
      </footer>
    </div>
  );
}

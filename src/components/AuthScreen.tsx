"use client";

import { Crown, Eye, EyeOff, Star } from "lucide-react";
import { useEffect, useState } from "react";
import type { SafeUser } from "@/lib/types";

const GOOGLE_AUTH_ERRORS: Record<string, string> = {
  google_not_configured:
    "Google Sign-In isn't set up yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to enable it — or use email/phone & password below.",
  google_cancelled: "Google sign-in was cancelled. Try again anytime.",
  google_state: "Google sign-in session expired. Please try again.",
  google_token: "Could not verify with Google. Please try again.",
  google_profile: "Could not load your Google profile. Please try again.",
  google_email: "Your Google account email must be verified to sign in.",
  google_failed: "Google sign-in failed. Please try again.",
};

interface AuthScreenProps {
  onSuccess: (user: SafeUser) => void;
}

const SHOWCASE_POSTERS = [
  {
    category: "MOVIES",
    title: "Interstellar",
    meta: "SCI-FI · 2014",
    rating: "9.4",
    accent: "#e57b45",
    image:
      "https://m.media-amazon.com/images/M/MV5BYzdjMDAxZGItMjI2My00ODA1LTlkNzItOWFjMDU5ZDJlYWY3XkEyXkFqcGc@._V1_.jpg",
    rotate: "-7deg",
    translate: "translate-y-7",
    featured: false,
  },
  {
    category: "K-DRAMA",
    title: "Goblin",
    meta: "16 EPS · 2016",
    rating: "9.2",
    accent: "#e85470",
    image:
      "https://m.media-amazon.com/images/M/MV5BNWIyNTA3MmItNzY5ZS00NmZhLThjMWYtZjIxYzllZWU5YWIzXkEyXkFqcGc@._V1_.jpg",
    rotate: "-2deg",
    translate: "-translate-y-5",
    featured: true,
  },
  {
    category: "ANIME",
    title: "Attack on Titan",
    meta: "SERIES · 2013",
    rating: "9.6",
    accent: "#38a3e0",
    image:
      "https://s4.anilist.co/file/anilistcdn/media/anime/cover/large/bx16498-buvcRTBx4NSm.jpg",
    rotate: "3deg",
    translate: "translate-y-5",
    featured: false,
  },
  {
    category: "GAMES",
    title: "Elden Ring",
    meta: "ACTION RPG · 2022",
    rating: "9.5",
    accent: "#28c281",
    image:
      "https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1245620/library_600x900_2x.jpg",
    rotate: "7deg",
    translate: "-translate-y-2",
    featured: false,
  },
];

export function AuthScreen({ onSuccess }: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [displayName, setDisplayName] = useState("");
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("auth_error");
    if (code && GOOGLE_AUTH_ERRORS[code]) {
      setError(GOOGLE_AUTH_ERRORS[code]);
      window.history.replaceState({}, "", "/");
    }
  }, []);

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
    <div className="grid min-h-screen w-full lg:grid-cols-12">
      {/* Left Cinematic Poster Showcase */}
      <div className="relative hidden overflow-hidden border-r border-[var(--border-subtle)] bg-[#0f0c0a] lg:col-span-7 lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-14">
        {/* Atmospheric multi-tone backdrop glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-28 -left-24 h-[460px] w-[460px] rounded-full opacity-25 blur-[130px]"
          style={{ background: "#e57b45" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 -bottom-24 h-[420px] w-[420px] rounded-full opacity-20 blur-[130px]"
          style={{ background: "#38a3e0" }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/3 left-1/2 h-[340px] w-[340px] -translate-x-1/2 rounded-full opacity-15 blur-[120px]"
          style={{ background: "#e85470" }}
        />

        {/* Top Wordmark */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span
              className="font-editorial flex h-9 w-9 items-center justify-center rounded-xl border text-lg font-bold shadow-[0_0_24px_rgba(229,123,69,0.28)]"
              style={{
                borderColor: "rgba(229,123,69,0.45)",
                background:
                  "linear-gradient(155deg, rgba(229,123,69,0.2) 0%, rgba(22,17,14,0.95) 100%)",
                color: "#e57b45",
              }}
            >
              W
            </span>
            <span className="font-mono-label text-xs font-semibold tracking-[0.34em] text-[#f4efe8] uppercase">
              WRAPPED
            </span>
          </div>
          <span className="font-mono-label rounded-full border border-white/10 bg-white/[0.03] px-3 py-1 text-[10px] tracking-[0.22em] text-[#a89f95] uppercase">
            YEAR-IN-REVIEW ARCHIVE
          </span>
        </div>

        {/* Rich Editorial Poster Wall */}
        <div className="relative z-10 my-6 flex items-center justify-center py-6">
          <div className="flex items-center justify-center -space-x-3 xl:space-x-4">
            {SHOWCASE_POSTERS.map((poster) => (
              <div
                key={poster.category}
                className={`group relative aspect-[2/3] w-40 overflow-hidden rounded-2xl border bg-[#161210] shadow-[0_28px_70px_rgba(0,0,0,0.8)] transition-all duration-500 ease-out hover:z-30 hover:-translate-y-4 hover:scale-[1.07] hover:rotate-0 xl:w-44 ${poster.translate} ${
                  poster.featured
                    ? "z-20 border-amber-400/60 shadow-[0_0_40px_rgba(232,84,112,0.25),0_28px_70px_rgba(0,0,0,0.85)]"
                    : "z-10 border-white/15"
                }`}
                style={{ transform: `rotate(${poster.rotate})` }}
              >
                <img
                  src={poster.image}
                  alt={poster.title}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                />
                {/* Cinematic vignette & glass sheen */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/95 via-black/20 to-black/30"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-white/10 to-transparent"
                />

                {/* Top badges */}
                <div className="absolute inset-x-2.5 top-2.5 flex items-center justify-between gap-1">
                  {poster.featured ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-400 px-1.5 py-0.5 text-[8px] font-extrabold tracking-[0.06em] text-black uppercase shadow">
                      <Crown className="h-2.5 w-2.5 fill-black" />
                      Pick
                    </span>
                  ) : (
                    <span />
                  )}
                  <span className="inline-flex items-center gap-0.5 rounded-md bg-black/70 px-1.5 py-0.5 text-[9px] font-bold text-amber-300 backdrop-blur-xs">
                    <Star className="h-2.5 w-2.5 fill-amber-300" />
                    {poster.rating}
                  </span>
                </div>

                {/* Bottom title overlay */}
                <div className="absolute inset-x-3 bottom-3">
                  <div
                    className="mb-1.5 h-[2px] w-6 rounded-full"
                    style={{ backgroundColor: poster.accent }}
                  />
                  <p className="font-mono-label text-[9px] font-semibold tracking-[0.2em] text-white/75 uppercase">
                    {poster.category}
                  </p>
                  <p className="font-editorial mt-0.5 truncate text-sm font-bold text-white">
                    {poster.title}
                  </p>
                  <p className="font-mono-label text-[8px] tracking-[0.14em] text-white/50 uppercase">
                    {poster.meta}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Tagline (spaced cleanly above dev indicator) */}
        <div className="relative z-10 max-w-xl pb-4">
          <p className="font-editorial text-3xl leading-[1.15] font-semibold tracking-tight text-[#f4efe8] xl:text-[2.1rem]">
            Your stories, seasons &amp; worlds —{" "}
            <span className="italic" style={{ color: "#e57b45" }}>
              curated by year.
            </span>
          </p>
          <p className="mt-2.5 text-xs text-[#a89f95]">
            Track Movies, Series, K-Dramas, Anime &amp; Games · Rate favorites · Crown awards · Share with friends.
          </p>
        </div>
      </div>

      {/* Right Auth Form Column */}
      <div className="flex min-h-screen flex-col items-center justify-center px-5 py-10 sm:px-8 lg:col-span-5 lg:px-10">
        {/* Mobile wordmark */}
        <div className="mb-8 flex items-center gap-2.5 lg:hidden">
          <span
            className="font-editorial flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--border-strong)] text-base font-bold"
            style={{
              backgroundColor: "var(--accent-soft)",
              color: "var(--accent)",
            }}
          >
            W
          </span>
          <span className="font-mono-label text-xs font-semibold tracking-[0.3em] text-[var(--text-primary)] uppercase">
            WRAPPED
          </span>
        </div>

        <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/92 p-6 shadow-2xl backdrop-blur-md sm:p-8">
          {/* Mode toggle */}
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

          <div className="mb-6">
            <p className="font-mono-label text-[10px] tracking-[0.22em] text-[var(--accent)] uppercase">
              {mode === "signup" ? "NEW ARCHIVE" : "WELCOME BACK"}
            </p>
            <h1 className="font-display-wide mt-1.5 text-xl font-bold tracking-tight text-[var(--text-primary)]">
              {mode === "signup" ? "Create Your Wrapped" : "Sign in to Wrapped"}
            </h1>
            <p className="mt-1.5 text-xs text-[var(--text-secondary)]">
              {mode === "signup"
                ? "Use your email or phone number and password — no OTP needed."
                : "Enter your email or phone number and password to continue."}
            </p>
          </div>

          {/* Continue with Google OAuth */}
          <a
            href="/api/auth/google"
            className="mb-4 flex w-full items-center justify-center gap-2.5 rounded-lg border border-[var(--border-strong)] bg-[var(--bg-primary)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:bg-[var(--bg-hover)]"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.8-.07-1.6-.21-2.36H12v4.47h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.73Z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.96-1.07 7.95-2.9l-3.87-3c-1.07.72-2.45 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.25v3.1A12 12 0 0 0 12 24Z"
              />
              <path
                fill="#FBBC05"
                d="M5.25 14.28A7.2 7.2 0 0 1 4.87 12c0-.79.14-1.56.38-2.28V6.62H1.25a12 12 0 0 0 0 10.76l4-3.1Z"
              />
              <path
                fill="#EA4335"
                d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.18 15.24 0 12 0A12 12 0 0 0 1.25 6.62l4 3.1C6.2 6.89 8.86 4.77 12 4.77Z"
              />
            </svg>
            Continue with Google
          </a>

          <div className="mb-4 flex items-center gap-3 text-[10px] font-medium tracking-[0.2em] text-[var(--text-muted)] uppercase">
            <span className="h-px flex-1 bg-[var(--border-subtle)]" />
            <span>or</span>
            <span className="h-px flex-1 bg-[var(--border-subtle)]" />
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
                  className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] py-2.5 pr-11 pl-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-2 z-10 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md bg-[var(--bg-primary)]/90 text-[var(--text-secondary)] transition hover:bg-[var(--bg-hover)] hover:text-[var(--accent)]"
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
              className="mt-1 w-full rounded-lg px-4 py-3 text-sm font-semibold transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60"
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

        <a
          href="/download"
          className="mt-5 inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 px-4 py-1.5 text-[11px] font-medium text-[var(--text-secondary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
        >
          Get Wrapped for Windows, Mac &amp; Android →
        </a>
      </div>
    </div>
  );
}

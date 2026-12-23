"use client";

import { Eye, EyeOff } from "lucide-react";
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
    title: "CINEMA",
    accent: "#e07a4b",
    bg: "linear-gradient(155deg, #2b1610 0%, #150d0b 55%, #0c0a09 100%)",
    motif: "circle",
    rotate: "-6deg",
    translate: "translate-y-4",
  },
  {
    title: "K-DRAMA",
    accent: "#e0526d",
    bg: "linear-gradient(155deg, #2b111a 0%, #160c11 55%, #0c090b 100%)",
    motif: "arch",
    rotate: "-2deg",
    translate: "-translate-y-4",
  },
  {
    title: "ANIME",
    accent: "#38a3e0",
    bg: "linear-gradient(155deg, #0e2230 0%, #0b151e 55%, #090b0f 100%)",
    motif: "horizon",
    rotate: "3deg",
    translate: "translate-y-6",
  },
  {
    title: "GAMES",
    accent: "#28c281",
    bg: "linear-gradient(155deg, #0d251b 0%, #0a1712 55%, #080c0a 100%)",
    motif: "diamond",
    rotate: "7deg",
    translate: "-translate-y-2",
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
      {/* Left Side: Open, stylish atmospheric poster stage */}
      <div className="relative flex min-h-[210px] flex-col justify-between overflow-hidden border-b border-[var(--border-subtle)] bg-[#0b0a09] p-6 sm:p-10 lg:col-span-7 lg:min-h-screen lg:border-r lg:border-b-0">
        {/* Ambient multi-hue cinema glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 22% 30%, rgba(224,122,75,0.22), transparent 45%), radial-gradient(circle at 75% 25%, rgba(56,163,224,0.16), transparent 42%), radial-gradient(circle at 55% 80%, rgba(224,82,109,0.16), transparent 48%)",
          }}
        />

        {/* Subtle cinema grain lines */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 4px)",
          }}
        />

        {/* Minimal corner brand mark */}
        <div className="relative z-10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-7 w-7 items-center justify-center rounded-md border border-white/15 bg-black/50 font-editorial text-base italic"
              style={{ color: "var(--accent)" }}
            >
              W
            </span>
            <span className="font-mono-label text-[11px] tracking-[0.26em] text-white/75 uppercase">
              WRAPPED
            </span>
          </div>
          <span className="font-mono-label text-[10px] tracking-[0.22em] text-white/40 uppercase">
            ARCHIVE EDITION
          </span>
        </div>

        {/* Center stylized floating poster wall (desktop & tablet visual stage) */}
        <div
          aria-hidden="true"
          className="relative z-10 my-auto hidden items-center justify-center py-10 sm:flex"
        >
          <div className="grid grid-cols-4 gap-4 lg:gap-5">
            {SHOWCASE_POSTERS.map((poster) => (
              <div
                key={poster.title}
                className={`relative aspect-[2/3] w-28 overflow-hidden rounded-xl border border-white/15 shadow-2xl transition-transform duration-700 hover:scale-105 lg:w-36 xl:w-40 ${poster.translate}`}
                style={{
                  background: poster.bg,
                  transform: `rotate(${poster.rotate})`,
                }}
              >
                {/* Abstract editorial artwork inside each poster */}
                <div className="absolute inset-0 flex items-center justify-center">
                  {poster.motif === "circle" && (
                    <div
                      className="h-20 w-20 rounded-full border opacity-60 blur-[0.5px]"
                      style={{
                        borderColor: poster.accent,
                        background: `radial-gradient(circle, ${poster.accent}55, transparent 70%)`,
                      }}
                    />
                  )}
                  {poster.motif === "arch" && (
                    <div
                      className="h-28 w-16 rounded-t-full border opacity-65"
                      style={{
                        borderColor: poster.accent,
                        background: `linear-gradient(180deg, ${poster.accent}44, transparent)`,
                      }}
                    />
                  )}
                  {poster.motif === "horizon" && (
                    <div className="flex flex-col items-center gap-2">
                      <div
                        className="h-14 w-14 rounded-full opacity-75"
                        style={{
                          background: `linear-gradient(180deg, ${poster.accent}, transparent)`,
                        }}
                      />
                      <div
                        className="h-px w-20 opacity-50"
                        style={{ backgroundColor: poster.accent }}
                      />
                    </div>
                  )}
                  {poster.motif === "diamond" && (
                    <div
                      className="h-16 w-16 rotate-45 border opacity-65"
                      style={{
                        borderColor: poster.accent,
                        background: `linear-gradient(135deg, ${poster.accent}44, transparent)`,
                      }}
                    />
                  )}
                </div>

                {/* Poster subtle bottom framing */}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/40 to-transparent p-3">
                  <div
                    className="mb-1 h-[2px] w-6"
                    style={{ backgroundColor: poster.accent }}
                  />
                  <span className="font-mono-label text-[9px] tracking-[0.22em] text-white/75 uppercase">
                    {poster.title}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom minimal atmospheric caption */}
        <div className="relative z-10 flex items-end justify-between gap-4">
          <p className="font-editorial text-xl leading-snug text-white/85 sm:text-2xl">
            Your stories, seasons &amp; worlds —{" "}
            <span className="italic" style={{ color: "var(--accent)" }}>
              curated by year.
            </span>
          </p>
        </div>
      </div>

      {/* Right Side: Focused Sign In / Sign Up Dialog Panel */}
      <div className="flex items-center justify-center bg-[var(--bg-primary)]/90 px-5 py-10 backdrop-blur-md sm:px-10 lg:col-span-5">
        <div className="w-full max-w-md rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/95 p-6 shadow-2xl sm:p-8">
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
      </div>
    </div>
  );
}

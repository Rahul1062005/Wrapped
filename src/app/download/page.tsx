import type { Metadata } from "next";
import { ArrowLeft, Download, Laptop, Monitor, Smartphone } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Download Wrapped — Windows, Mac & Android",
  description:
    "Download official Wrapped installers for Windows (.exe), macOS (.dmg), and Android (.apk).",
};

const RELEASE_BASE =
  "https://github.com/Rahul1062005/Wrapped/releases/latest/download";
const RELEASES_PAGE = "https://github.com/Rahul1062005/Wrapped/releases";

export default function DownloadPage() {
  return (
    <div className="min-h-screen px-5 py-8 sm:px-10 lg:px-14">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/85 px-3.5 py-2 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Wrapped
        </Link>

        <a
          href={RELEASES_PAGE}
          target="_blank"
          rel="noopener noreferrer"
          className="font-mono-label text-[10px] tracking-[0.2em] text-[var(--text-muted)] uppercase hover:text-[var(--accent)]"
        >
          All Releases ↗
        </a>
      </header>

      <main className="mx-auto mt-10 w-full max-w-5xl pb-20">
        <div className="flex items-center gap-4">
          <img
            src="/icon-192.png"
            alt="Wrapped logo"
            className="h-14 w-14 rounded-2xl border border-[var(--border-subtle)] shadow-lg"
          />
          <div>
            <p className="font-mono-label text-[10px] tracking-[0.24em] text-[var(--accent)] uppercase">
              GET WRAPPED
            </p>
            <h1 className="font-editorial text-3xl font-bold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Download Wrapped
            </h1>
          </div>
        </div>

        <p className="mt-4 max-w-2xl text-sm text-[var(--text-secondary)]">
          Install Wrapped directly on your phone or computer. Every app connects
          live to your account with Google Sign-In, Supabase cloud sync, and
          real pop-up notifications — updates arrive automatically.
        </p>

        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          {/* Windows */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 p-6">
            <div>
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)]"
                style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
              >
                <Monitor className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
                Windows PC
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Full Windows installer (`.exe`, 64-bit) with desktop icon, Start
                Menu shortcut, and native notifications.
              </p>
            </div>
            <div className="mt-5">
              <a
                href={`${RELEASE_BASE}/Wrapped-Setup.exe`}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition hover:opacity-90"
                style={{
                  backgroundColor: "var(--accent)",
                  color: "var(--accent-contrast)",
                }}
              >
                <Download className="h-4 w-4" />
                Download for Windows (.exe)
              </a>
              <p className="mt-2 text-[10px] text-[var(--text-muted)]">
                If Windows SmartScreen warns about a new publisher, click{" "}
                <strong>More info → Run anyway</strong>.
              </p>
            </div>
          </div>

          {/* Android */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 p-6">
            <div>
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)]"
                style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
              >
                <Smartphone className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
                Android Phone
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Installable `.apk` built with Chrome Trusted Web Activity —
                supports Google Sign-In and background Accept/Decline
                notifications.
              </p>
            </div>
            <div className="mt-5">
              <a
                href={`${RELEASE_BASE}/Wrapped.apk`}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition hover:opacity-90"
                style={{
                  backgroundColor: "var(--accent)",
                  color: "var(--accent-contrast)",
                }}
              >
                <Download className="h-4 w-4" />
                Download for Android (.apk)
              </a>
              <p className="mt-2 text-[10px] text-[var(--text-muted)]">
                Open the downloaded file and allow <strong>Install unknown apps</strong>{" "}
                when Android asks.
              </p>
            </div>
          </div>

          {/* macOS */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 p-6">
            <div>
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)]"
                style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
              >
                <Laptop className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
                macOS (Mac)
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Real Mac `.dmg` installers for both Apple Silicon (M1/M2/M3/M4)
                and Intel Macs.
              </p>
            </div>
            <div className="mt-5 flex flex-col gap-2">
              <a
                href={`${RELEASE_BASE}/Wrapped-arm64.dmg`}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition hover:opacity-90"
                style={{
                  backgroundColor: "var(--accent)",
                  color: "var(--accent-contrast)",
                }}
              >
                <Download className="h-4 w-4" />
                Apple Silicon (.dmg)
              </a>
              <a
                href={`${RELEASE_BASE}/Wrapped-x64.dmg`}
                className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-4 text-xs font-medium text-[var(--text-primary)] transition hover:border-[var(--accent)]"
              >
                <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
                Intel Mac (.dmg)
              </a>
              <p className="mt-1 text-[10px] text-[var(--text-muted)]">
                First launch on an unsigned app: right-click →{" "}
                <strong>Open</strong>.
              </p>
            </div>
          </div>

          {/* iPhone / iPad */}
          <div className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/80 p-6">
            <div>
              <div
                className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--border-subtle)]"
                style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}
              >
                <Smartphone className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-[var(--text-primary)]">
                iPhone &amp; iPad
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Apple doesn&apos;t allow direct `.ipa` sideloading without a
                paid App Store account — install free via Safari:
              </p>
            </div>
            <ol className="mt-5 space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)]/60 p-4 text-xs text-[var(--text-secondary)]">
              <li>
                <strong className="text-[var(--text-primary)]">1.</strong> Open{" "}
                <span className="text-[var(--accent)]">wrapped-sandy-xi.vercel.app</span>{" "}
                in Safari.
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">2.</strong> Tap{" "}
                <strong>Share</strong> → <strong>Add to Home Screen</strong>.
              </li>
              <li>
                <strong className="text-[var(--text-primary)]">3.</strong> Open
                Wrapped from your home screen and enable notifications in{" "}
                <strong>Profile → Edit Profile</strong>.
              </li>
            </ol>
          </div>
        </div>
      </main>
    </div>
  );
}

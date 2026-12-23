"use client";

import { useEffect, useState } from "react";

export function SplashScreen() {
  const [phase, setPhase] = useState<"visible" | "fading" | "gone">("visible");

  useEffect(() => {
    // Only show splash once per tab session so back-navigation stays instant
    try {
      if (window.sessionStorage.getItem("wrapped_splash_shown") === "1") {
        setPhase("gone");
        return;
      }
      window.sessionStorage.setItem("wrapped_splash_shown", "1");
    } catch {
      // Proceed with splash if storage unavailable
    }

    const fadeTimer = window.setTimeout(() => setPhase("fading"), 1250);
    const hideTimer = window.setTimeout(() => setPhase("gone"), 1750);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  if (phase === "gone") return null;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#120f0d] transition-opacity duration-500 ${
        phase === "fading" ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      {/* Warm ambient spotlight */}
      <div
        className="pointer-events-none absolute h-72 w-72 rounded-full blur-3xl opacity-25"
        style={{ backgroundColor: "var(--accent, #e57b45)" }}
      />

      <div className="animate-splash-logo relative flex flex-col items-center">
        {/* Wrapped W Logo Emblem */}
        <div
          className="font-editorial flex h-20 w-20 items-center justify-center rounded-2xl border text-5xl font-bold shadow-[0_0_50px_rgba(229,123,69,0.28)]"
          style={{
            borderColor: "rgba(229, 123, 69, 0.55)",
            background:
              "linear-gradient(155deg, rgba(229,123,69,0.22) 0%, rgba(28,22,18,0.95) 100%)",
            color: "#e57b45",
          }}
        >
          W
        </div>

        <p className="font-mono-label mt-5 text-sm font-semibold tracking-[0.42em] text-[#f4efe8] uppercase">
          WRAPPED
        </p>

        <div className="mt-3 h-[2px] w-28 overflow-hidden rounded-full bg-white/10">
          <div
            className="animate-splash-bar h-full w-full origin-left rounded-full"
            style={{ backgroundColor: "#e57b45" }}
          />
        </div>

        <p className="mt-2.5 text-[11px] tracking-[0.14em] text-[#a89f95]">
          Your Personal Media Archive
        </p>
      </div>
    </div>
  );
}

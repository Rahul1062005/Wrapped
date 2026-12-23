"use client";

import { Bell, BellOff, BellRing, Check, Loader2, Smartphone } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

type PushStatus =
  | "loading"
  | "unsupported"
  | "ios_needs_install"
  | "not_configured"
  | "denied"
  | "enabled"
  | "disabled";

export function PushNotificationsCard({ compact = false }: { compact?: boolean }) {
  const [status, setStatus] = useState<PushStatus>("loading");
  const [publicKey, setPublicKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const checkStatus = useCallback(async () => {
    if (typeof window === "undefined") return;

    const isIos =
      /iPad|iPhone|iPod/.test(navigator.userAgent) &&
      !(window as unknown as { MSStream?: unknown }).MSStream;
    const isStandalone =
      window.matchMedia?.("(display-mode: standalone)").matches ||
      Boolean((navigator as unknown as { standalone?: boolean }).standalone);

    const hasApis =
      "serviceWorker" in navigator &&
      "PushManager" in window &&
      "Notification" in window;

    if (!hasApis) {
      setStatus(isIos && !isStandalone ? "ios_needs_install" : "unsupported");
      return;
    }

    try {
      const res = await fetch("/api/push/subscribe");
      if (!res.ok) {
        setStatus("not_configured");
        return;
      }
      const data = (await res.json()) as {
        configured: boolean;
        publicKey: string | null;
      };
      if (!data.configured || !data.publicKey) {
        setStatus("not_configured");
        return;
      }
      setPublicKey(data.publicKey);

      if (Notification.permission === "denied") {
        setStatus("denied");
        return;
      }

      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      setStatus(sub && Notification.permission === "granted" ? "enabled" : "disabled");
    } catch {
      setStatus("disabled");
    }
  }, []);

  useEffect(() => {
    void checkStatus();
  }, [checkStatus]);

  async function handleEnable() {
    if (!publicKey || busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "disabled");
        setFeedback(
          permission === "denied"
            ? "Notifications were blocked. Allow them in your browser/phone settings."
            : "Permission dismissed."
        );
        return;
      }

      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;

      const existing = await reg.pushManager.getSubscription();
      const sub =
        existing ??
        (await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(publicKey),
        }));

      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub.toJSON() }),
      });

      if (!res.ok) {
        const err = (await res.json().catch(() => ({}))) as { error?: string };
        setFeedback(err.error || "Could not turn on notifications.");
        return;
      }

      setStatus("enabled");
      setFeedback("Notifications enabled on this device!");
      setTimeout(() => setFeedback(null), 3000);
    } catch {
      setFeedback("Could not enable notifications on this device.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDisable() {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const reg = await navigator.serviceWorker.getRegistration("/sw.js");
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      const endpoint = sub?.endpoint ?? null;
      if (sub) {
        await sub.unsubscribe().catch(() => {});
      }
      await fetch("/api/push/subscribe", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endpoint }),
      });
      setStatus("disabled");
      setFeedback("Turned off on this device.");
      setTimeout(() => setFeedback(null), 2500);
    } finally {
      setBusy(false);
    }
  }

  async function handleTest() {
    if (busy) return;
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sendTest: true }),
      });
      if (res.ok) {
        setFeedback("Test alert sent! Watch your notifications.");
      } else {
        setFeedback("Could not send test alert.");
      }
      setTimeout(() => setFeedback(null), 3500);
    } finally {
      setBusy(false);
    }
  }

  if (compact && status === "enabled") return null;
  if (compact && (status === "loading" || status === "unsupported" || status === "not_configured")) {
    return null;
  }

  return (
    <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)]/70 p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)]"
            style={{
              backgroundColor:
                status === "enabled" ? "rgba(16,185,129,0.12)" : "var(--accent-soft)",
              color: status === "enabled" ? "#34d399" : "var(--accent)",
            }}
          >
            {status === "enabled" ? (
              <BellRing className="h-5 w-5" />
            ) : status === "denied" ? (
              <BellOff className="h-5 w-5" />
            ) : (
              <Bell className="h-5 w-5" />
            )}
          </div>
          <div>
            <p className="text-sm font-bold text-[var(--text-primary)]">
              App Notifications
            </p>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
              {status === "loading" && "Checking notification support..."}
              {status === "enabled" &&
                "Active on this device — you'll get pop-up alerts for messages & friend requests (with Accept/Decline buttons!)."}
              {status === "disabled" &&
                "Get native pop-up alerts for new messages and friend requests — even when Wrapped is closed."}
              {status === "denied" &&
                "Blocked in your browser or phone settings. Open site permissions to allow notifications."}
              {status === "ios_needs_install" &&
                "On iPhone, tap Share → Add to Home Screen, then open Wrapped from your home screen to turn on notifications."}
              {status === "unsupported" &&
                "This browser doesn't support push notifications. Try Chrome, Edge, or Firefox."}
              {status === "not_configured" &&
                "Push keys aren't set on the server yet."}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {status === "disabled" && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleEnable()}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition disabled:opacity-50"
              style={{
                backgroundColor: "var(--accent)",
                color: "var(--accent-contrast)",
              }}
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Bell className="h-3.5 w-3.5" />
              )}
              Allow Notifications
            </button>
          )}

          {status === "enabled" && (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleTest()}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs font-semibold text-[var(--text-primary)] transition hover:border-[var(--accent)] hover:text-[var(--accent)] disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Send Test
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleDisable()}
                className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-3 text-xs font-medium text-[var(--text-secondary)] transition hover:border-rose-500/50 hover:text-rose-400 disabled:opacity-50"
              >
                Turn Off
              </button>
            </>
          )}

          {status === "ios_needs_install" && (
            <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-primary)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-muted)]">
              <Smartphone className="h-3.5 w-3.5 text-[var(--accent)]" />
              Add to Home Screen
            </span>
          )}
        </div>
      </div>

      {feedback && (
        <p className="mt-2.5 text-xs font-medium text-[var(--accent)]">{feedback}</p>
      )}
    </div>
  );
}

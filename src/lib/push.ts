import crypto from "node:crypto";
import * as webpush from "web-push";

export interface PushNotificationPayload {
  title: string;
  body: string;
  url?: string;
  tag?: string;
  type?: "message" | "friend_request" | "friend_accepted" | "test";
  requestFromHandle?: string;
  actions?: Array<{ action: string; title: string }>;
}

export interface BrowserPushSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

function getSupabaseConfig(): { url: string; serviceKey: string } | null {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !serviceKey) return null;
  return { url, serviceKey };
}

async function sbFetch<T>(
  cfg: { url: string; serviceKey: string },
  endpoint: string,
  init: RequestInit = {}
): Promise<T> {
  const headers: Record<string, string> = {
    apikey: cfg.serviceKey,
    ...(cfg.serviceKey.startsWith("sb_secret_")
      ? {}
      : { Authorization: `Bearer ${cfg.serviceKey}` }),
    "Content-Type": "application/json",
    ...(init.headers as Record<string, string> | undefined),
  };
  const res = await fetch(`${cfg.url}/rest/v1/${endpoint}`, {
    ...init,
    headers,
    cache: "no-store",
  });
  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Supabase error ${res.status}: ${errText}`);
  }
  const text = await res.text();
  return (text ? JSON.parse(text) : null) as T;
}

export function getVapidConfig(): {
  publicKey: string;
  privateKey: string;
  subject: string;
} | null {
  const publicKey = (
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ||
    process.env.VAPID_PUBLIC_KEY ||
    ""
  ).trim();
  const privateKey = (process.env.VAPID_PRIVATE_KEY || "").trim();
  const subject = (
    process.env.VAPID_SUBJECT || "mailto:notifications@wrapped-sandy-xi.vercel.app"
  ).trim();

  if (!publicKey || !privateKey) return null;
  return { publicKey, privateKey, subject };
}

export function isPushConfigured(): boolean {
  return Boolean(getVapidConfig() && getSupabaseConfig());
}

export function getVapidPublicKey(): string | null {
  return getVapidConfig()?.publicKey ?? null;
}

interface SbPushSubRow {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

export async function savePushSubscription(
  userId: string,
  sub: BrowserPushSubscription,
  userAgent?: string | null
): Promise<void> {
  const sb = getSupabaseConfig();
  if (!sb) throw new Error("CLOUD_REQUIRED");

  const endpoint = sub.endpoint?.trim();
  const p256dh = sub.keys?.p256dh?.trim();
  const auth = sub.keys?.auth?.trim();
  if (!endpoint || !p256dh || !auth) {
    throw new Error("INVALID_SUBSCRIPTION");
  }

  // Delete any existing record with the same endpoint first so switching accounts
  // on the same browser cleanly transfers the device subscription.
  await sbFetch(
    sb,
    `wrapped_push_subscriptions?endpoint=eq.${encodeURIComponent(endpoint)}`,
    { method: "DELETE" }
  ).catch(() => {});

  await sbFetch(sb, "wrapped_push_subscriptions", {
    method: "POST",
    body: JSON.stringify({
      id: crypto.randomUUID(),
      user_id: userId,
      endpoint,
      p256dh,
      auth,
      user_agent: userAgent?.slice(0, 300) || null,
      created_at: new Date().toISOString(),
    }),
  });
}

export async function removePushSubscription(
  userId: string,
  endpoint?: string | null
): Promise<void> {
  const sb = getSupabaseConfig();
  if (!sb) return;

  if (endpoint?.trim()) {
    await sbFetch(
      sb,
      `wrapped_push_subscriptions?user_id=eq.${encodeURIComponent(userId)}&endpoint=eq.${encodeURIComponent(endpoint.trim())}`,
      { method: "DELETE" }
    );
    return;
  }

  await sbFetch(
    sb,
    `wrapped_push_subscriptions?user_id=eq.${encodeURIComponent(userId)}`,
    { method: "DELETE" }
  );
}

export async function countUserPushSubscriptions(
  userId: string
): Promise<number> {
  const sb = getSupabaseConfig();
  if (!sb) return 0;

  const rows = await sbFetch<Array<{ id: string }>>(
    sb,
    `wrapped_push_subscriptions?user_id=eq.${encodeURIComponent(userId)}&select=id`
  );
  return rows?.length ?? 0;
}

export async function sendPushToUser(
  userId: string,
  payload: PushNotificationPayload
): Promise<{ sent: number; failed: number }> {
  const vapid = getVapidConfig();
  const sb = getSupabaseConfig();
  if (!vapid || !sb) return { sent: 0, failed: 0 };

  try {
    webpush.setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
  } catch {
    return { sent: 0, failed: 0 };
  }

  let subs: SbPushSubRow[] = [];
  try {
    subs =
      (await sbFetch<SbPushSubRow[]>(
        sb,
        `wrapped_push_subscriptions?user_id=eq.${encodeURIComponent(userId)}&select=id,user_id,endpoint,p256dh,auth`
      )) ?? [];
  } catch {
    return { sent: 0, failed: 0 };
  }

  if (subs.length === 0) return { sent: 0, failed: 0 };

  const bodyString = JSON.stringify({
    title: payload.title,
    body: payload.body,
    url: payload.url || "/profile",
    tag: payload.tag,
    type: payload.type || "message",
    requestFromHandle: payload.requestFromHandle,
    actions: payload.actions ?? [],
  });

  const results = await Promise.allSettled(
    subs.map(async (sub) => {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          bodyString,
          { TTL: 60 * 60 * 24 }
        );
        return true;
      } catch (err) {
        const statusCode = (err as { statusCode?: number }).statusCode;
        // Clean up expired or revoked browser subscriptions automatically
        if (statusCode === 404 || statusCode === 410) {
          await sbFetch(
            sb,
            `wrapped_push_subscriptions?id=eq.${encodeURIComponent(sub.id)}`,
            { method: "DELETE" }
          ).catch(() => {});
        }
        throw err;
      }
    })
  );

  let sent = 0;
  let failed = 0;
  for (const r of results) {
    if (r.status === "fulfilled") sent += 1;
    else failed += 1;
  }
  return { sent, failed };
}

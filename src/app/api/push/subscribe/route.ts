import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import {
  countUserPushSubscriptions,
  getVapidPublicKey,
  isPushConfigured,
  removePushSubscription,
  savePushSubscription,
  sendPushToUser,
  type BrowserPushSubscription,
} from "@/lib/push";

export async function GET() {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const configured = isPushConfigured();
  const publicKey = configured ? getVapidPublicKey() : null;
  const subscribedCount = configured
    ? await countUserPushSubscriptions(userId).catch(() => 0)
    : 0;

  return NextResponse.json({ configured, publicKey, subscribedCount });
}

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isPushConfigured()) {
    return NextResponse.json(
      { error: "Push notifications are not configured on the server yet." },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as {
      subscription?: BrowserPushSubscription;
      sendTest?: boolean;
    };

    if (body.sendTest) {
      const res = await sendPushToUser(userId, {
        title: "Wrapped notifications are ON",
        body: "You'll get pop-up alerts for new messages and friend requests.",
        url: "/profile?tab=friends",
        tag: "wrapped-test",
        type: "test",
      });
      return NextResponse.json({ ok: true, ...res });
    }

    if (!body.subscription?.endpoint || !body.subscription?.keys) {
      return NextResponse.json(
        { error: "Invalid push subscription." },
        { status: 400 }
      );
    }

    await savePushSubscription(
      userId,
      body.subscription,
      request.headers.get("user-agent")
    );
    const subscribedCount = await countUserPushSubscriptions(userId);
    return NextResponse.json({ ok: true, subscribedCount });
  } catch (err) {
    const msg = (err as Error).message;
    if (msg === "INVALID_SUBSCRIPTION") {
      return NextResponse.json(
        { error: "Invalid push subscription." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Could not save notification settings." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      endpoint?: string;
    };
    await removePushSubscription(userId, body.endpoint);
    const subscribedCount = await countUserPushSubscriptions(userId).catch(() => 0);
    return NextResponse.json({ ok: true, subscribedCount });
  } catch {
    return NextResponse.json(
      { error: "Could not disable notifications." },
      { status: 500 }
    );
  }
}

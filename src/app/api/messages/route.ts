import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { sendPushToUser } from "@/lib/push";
import {
  deleteOwnMessage,
  getBasicUserProfile,
  getConversationMessages,
  getConversations,
  getUnreadMessageCount,
  sendMessageToHandle,
} from "@/lib/socialDb";

export async function GET(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const peerHandle = searchParams.get("peer");

  try {
    if (peerHandle) {
      const thread = await getConversationMessages(userId, peerHandle);
      if (!thread) {
        return NextResponse.json({ error: "User not found." }, { status: 404 });
      }
      return NextResponse.json(thread);
    }

    const [conversations, unreadCount] = await Promise.all([
      getConversations(userId),
      getUnreadMessageCount(userId),
    ]);
    return NextResponse.json({ conversations, unreadCount });
  } catch {
    return NextResponse.json(
      { error: "Could not load messages." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { to?: string; body?: string };
    if (!body.to?.trim() || !body.body?.trim()) {
      return NextResponse.json(
        { error: "Recipient and message text are required." },
        { status: 400 }
      );
    }

    const message = await sendMessageToHandle(userId, body.to, body.body);

    // Best-effort native Web Push alert to recipient
    const sender = await getBasicUserProfile(userId);
    if (sender) {
      const preview =
        message.body.length > 100
          ? `${message.body.slice(0, 97)}...`
          : message.body;
      await sendPushToUser(message.recipientId, {
        title: `${sender.displayName} sent you a message`,
        body: preview,
        url: `/profile?dm=${encodeURIComponent(sender.handle)}`,
        tag: `dm-${sender.id}`,
        type: "message",
      }).catch(() => {});
    }

    return NextResponse.json({ message }, { status: 201 });
  } catch (err) {
    const code = (err as Error).message;
    if (code === "RECIPIENT_NOT_FOUND") {
      return NextResponse.json({ error: "User not found." }, { status: 404 });
    }
    if (code === "PRIVATE_PROFILE") {
      return NextResponse.json(
        { error: "You can only message public profiles or friends." },
        { status: 403 }
      );
    }
    if (code === "INVALID_MESSAGE") {
      return NextResponse.json(
        { error: "Message must be between 1 and 2000 characters." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: "Could not send message." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ error: "Missing message id." }, { status: 400 });
  }

  const ok = await deleteOwnMessage(userId, id);
  if (!ok) {
    return NextResponse.json({ error: "Message not found." }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}

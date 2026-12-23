import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { sendPushToUser } from "@/lib/push";
import {
  getBasicUserProfile,
  getConnectionsForUser,
  getFriendActivity,
  getPendingRequestCount,
  getUnreadMessageCount,
  searchProfiles,
  toggleFollowByHandle,
} from "@/lib/socialDb";

export async function GET(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q");
  const mode = searchParams.get("mode");

  try {
    if (mode === "unread") {
      const [unreadCount, pendingRequestsCount] = await Promise.all([
        getUnreadMessageCount(userId),
        getPendingRequestCount(userId),
      ]);
      return NextResponse.json({
        unreadCount,
        pendingRequestsCount,
        badgeCount: unreadCount + pendingRequestsCount,
      });
    }

    if (q !== null) {
      const results = await searchProfiles(q, userId);
      return NextResponse.json({ results });
    }

    const [connections, activity, unreadCount] = await Promise.all([
      getConnectionsForUser(userId),
      getFriendActivity(userId),
      getUnreadMessageCount(userId),
    ]);

    return NextResponse.json({
      following: connections.following,
      followers: connections.followers,
      incomingRequests: connections.incomingRequests,
      outgoingRequests: connections.outgoingRequests,
      activity,
      unreadCount,
      pendingRequestsCount: connections.incomingRequests.length,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not load friends data." },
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
    const body = (await request.json()) as { handle?: string };
    if (!body.handle?.trim()) {
      return NextResponse.json(
        { error: "Missing user handle." },
        { status: 400 }
      );
    }

    const result = await toggleFollowByHandle(userId, body.handle);
    if (!result) {
      return NextResponse.json(
        { error: "User not found or cannot add yourself." },
        { status: 404 }
      );
    }

    // Fire Web Push notification (non-blocking best-effort)
    if (result.didSendRequest || result.didAcceptRequest) {
      const actor = await getBasicUserProfile(userId);
      if (actor) {
        if (result.didSendRequest) {
          await sendPushToUser(result.targetId, {
            title: `${actor.displayName} sent you a friend request`,
            body: `Tap Accept or Decline, or open Wrapped to view @${actor.handle}.`,
            url: "/profile?tab=friends",
            tag: `freq-${actor.id}`,
            type: "friend_request",
            requestFromHandle: actor.handle,
            actions: [
              { action: "accept", title: "Accept" },
              { action: "decline", title: "Decline" },
            ],
          }).catch(() => {});
        } else if (result.didAcceptRequest) {
          await sendPushToUser(result.targetId, {
            title: `${actor.displayName} accepted your friend request`,
            body: `You and @${actor.handle} are now friends on Wrapped!`,
            url: `/u/${actor.handle}`,
            tag: `facc-${actor.id}`,
            type: "friend_accepted",
          }).catch(() => {});
        }
      }
    }

    return NextResponse.json({
      following: result.following,
      followersCount: result.followersCount,
      friendStatus: result.friendStatus,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not update friend status." },
      { status: 500 }
    );
  }
}

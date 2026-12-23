import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import {
  getConnectionsForUser,
  getFriendActivity,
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
      const unreadCount = await getUnreadMessageCount(userId);
      return NextResponse.json({ unreadCount });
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
      activity,
      unreadCount,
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
        { error: "User not found or cannot follow yourself." },
        { status: 404 }
      );
    }
    return NextResponse.json(result);
  } catch {
    return NextResponse.json(
      { error: "Could not update follow status." },
      { status: 500 }
    );
  }
}

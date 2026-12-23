import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { sendPushToUser } from "@/lib/push";
import { getBasicUserProfile, respondToFriendRequest } from "@/lib/socialDb";

export async function POST(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      handle?: string;
      action?: "accept" | "decline";
    };
    const handle = body.handle?.trim();
    const action = body.action;

    if (!handle || (action !== "accept" && action !== "decline")) {
      return NextResponse.json(
        { error: "Provide a valid handle and action (accept or decline)." },
        { status: 400 }
      );
    }

    const result = await respondToFriendRequest(userId, handle, action);
    if (!result) {
      return NextResponse.json(
        { error: "Pending friend request not found." },
        { status: 404 }
      );
    }

    if (action === "accept") {
      const accepter = await getBasicUserProfile(userId);
      if (accepter) {
        await sendPushToUser(result.senderId, {
          title: `${accepter.displayName} accepted your friend request`,
          body: `You and @${accepter.handle} are now friends on Wrapped!`,
          url: `/u/${accepter.handle}`,
          tag: `facc-${accepter.id}`,
          type: "friend_accepted",
        }).catch(() => {});
      }
    }

    return NextResponse.json({
      ok: true,
      friendStatus: result.friendStatus,
      followersCount: result.followersCount,
    });
  } catch {
    return NextResponse.json(
      { error: "Could not respond to friend request." },
      { status: 500 }
    );
  }
}

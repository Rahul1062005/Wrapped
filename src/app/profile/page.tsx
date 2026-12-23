import { redirect } from "next/navigation";
import { ProfileHubClient } from "@/components/ProfileHubClient";
import { getSessionUserId } from "@/lib/auth";
import { findUserById, getAllUserItems } from "@/lib/db";
import {
  getAwardsForUser,
  getConnectionsForUser,
  getConversations,
  getFriendActivity,
  getUnreadMessageCount,
} from "@/lib/socialDb";

export const dynamic = "force-dynamic";

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; dm?: string }>;
}) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/");

  const user = await findUserById(userId);
  if (!user) redirect("/");

  const sp = await searchParams;
  const [items, connections, activity, conversations, unreadCount, awards] =
    await Promise.all([
      getAllUserItems(user.id),
      getConnectionsForUser(user.id),
      getFriendActivity(user.id),
      getConversations(user.id),
      getUnreadMessageCount(user.id),
      getAwardsForUser(user.id),
    ]);

  const initialTab =
    sp.dm || sp.tab === "messages"
      ? "messages"
      : sp.tab === "friends"
      ? "friends"
      : sp.tab === "awards"
      ? "awards"
      : sp.tab === "edit"
      ? "edit"
      : "overview";

  return (
    <ProfileHubClient
      initialUser={user}
      items={items}
      initialAwards={awards}
      initialFollowing={connections.following}
      initialFollowers={connections.followers}
      initialIncomingRequests={connections.incomingRequests}
      initialOutgoingRequests={connections.outgoingRequests}
      initialActivity={activity}
      initialConversations={conversations}
      initialUnreadCount={unreadCount}
      initialTab={initialTab}
      initialDmHandle={sp.dm ?? null}
    />
  );
}

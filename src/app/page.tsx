import { getSessionUserId } from "@/lib/auth";
import { findUserById, getUserItemsForYear } from "@/lib/db";
import type { SafeUser, WrappedItem } from "@/lib/types";
import { WrappedAppClient } from "@/components/WrappedAppClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const userId = await getSessionUserId();
  let initialUser: SafeUser | null = null;
  let initialItems: WrappedItem[] = [];

  if (userId) {
    initialUser = await findUserById(userId);
    if (initialUser) {
      initialItems = await getUserItemsForYear(
        initialUser.id,
        initialUser.activeYear
      );
    }
  }

  return (
    <WrappedAppClient
      initialUser={initialUser}
      initialItems={initialItems}
    />
  );
}

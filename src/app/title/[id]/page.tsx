import { notFound, redirect } from "next/navigation";
import { TitleDetailClient } from "@/components/TitleDetailClient";
import { getSessionUserId } from "@/lib/auth";
import {
  findUserById,
  getItemByIdForUser,
  getRelatedItemsForSection,
  updateItemForUser,
} from "@/lib/db";
import { findYoutubeTrailerId } from "@/lib/mediaProviders";

export const dynamic = "force-dynamic";

export default async function TitleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const userId = await getSessionUserId();
  if (!userId) {
    redirect("/");
  }

  const { id } = await params;
  const [user, initialItem] = await Promise.all([
    findUserById(userId),
    getItemByIdForUser(userId, id),
  ]);
  if (!user) {
    redirect("/");
  }

  let item = initialItem;
  if (!item) {
    notFound();
  }

  // Run trailer backfill with a short cap so opening a title page stays snappy
  if (!item.trailerYoutubeId && !item.trailerUrl) {
    const ytId = await Promise.race([
      findYoutubeTrailerId(item.title, item.releaseYear, item.category),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 1500)),
    ]);
    if (ytId) {
      const updated = await updateItemForUser(user.id, item.id, {
        trailerYoutubeId: ytId,
        trailerUrl: `https://www.youtube.com/watch?v=${ytId}`,
      });
      if (updated) {
        item = updated;
      }
    }
  }

  const relatedItems = await getRelatedItemsForSection(
    user.id,
    item.year,
    item.category,
    item.section,
    item.id
  );

  return (
    <TitleDetailClient
      user={user}
      initialItem={item}
      relatedItems={relatedItems}
    />
  );
}

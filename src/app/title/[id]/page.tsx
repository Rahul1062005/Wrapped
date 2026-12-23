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

  const user = await findUserById(userId);
  if (!user) {
    redirect("/");
  }

  const { id } = await params;
  let item = await getItemByIdForUser(user.id, id);
  if (!item) {
    notFound();
  }

  // Automatically backfill missing YouTube trailer IDs for existing titles
  if (!item.trailerYoutubeId && !item.trailerUrl) {
    const ytId = await findYoutubeTrailerId(
      item.title,
      item.releaseYear,
      item.category
    );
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

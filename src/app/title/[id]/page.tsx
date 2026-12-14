import { notFound, redirect } from "next/navigation";
import { TitleDetailClient } from "@/components/TitleDetailClient";
import { getSessionUserId } from "@/lib/auth";
import {
  findUserById,
  getItemByIdForUser,
  getRelatedItemsForSection,
} from "@/lib/db";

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
  const item = await getItemByIdForUser(user.id, id);
  if (!item) {
    notFound();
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

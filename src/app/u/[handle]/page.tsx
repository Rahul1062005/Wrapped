import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicProfileClient } from "@/components/PublicProfileClient";
import { getSessionUserId } from "@/lib/auth";
import { getAllUserItems } from "@/lib/db";
import {
  computeTasteMatch,
  getAwardsForUser,
  getPublicProfileMetadata,
  getPublicProfilePageData,
} from "@/lib/socialDb";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const meta = await getPublicProfileMetadata(handle);
  if (!meta) return { title: "Profile Not Found — Wrapped" };
  return {
    title: `${meta.displayName} (@${meta.handle}) — Wrapped`,
    description:
      meta.bio ||
      `Explore ${meta.displayName}'s personal media archive on Wrapped.`,
  };
}

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const viewerUserId = await getSessionUserId();
  const data = await getPublicProfilePageData(handle, viewerUserId);
  if (!data) notFound();

  const [awards, viewerItems] = await Promise.all([
    data.privateBlocked ? Promise.resolve([]) : getAwardsForUser(data.profile.id),
    viewerUserId && !data.profile.isSelf && !data.privateBlocked
      ? getAllUserItems(viewerUserId)
      : Promise.resolve([]),
  ]);

  const tasteMatch =
    viewerUserId && !data.profile.isSelf && !data.privateBlocked
      ? computeTasteMatch(viewerItems, data.items)
      : null;

  return (
    <PublicProfileClient
      initialProfile={data.profile}
      years={data.years}
      preferences={data.preferences}
      items={data.items}
      awards={awards}
      tasteMatch={tasteMatch}
      privateBlocked={data.privateBlocked}
      viewerUserId={viewerUserId}
    />
  );
}

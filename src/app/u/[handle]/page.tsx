import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PublicProfileClient } from "@/components/PublicProfileClient";
import { getSessionUserId } from "@/lib/auth";
import { getPublicProfilePageData } from "@/lib/socialDb";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const data = await getPublicProfilePageData(handle, null);
  if (!data) return { title: "Profile Not Found — Wrapped" };
  return {
    title: `${data.profile.displayName} (@${data.profile.handle}) — Wrapped`,
    description:
      data.profile.bio ||
      `Explore ${data.profile.displayName}'s personal media archive on Wrapped.`,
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

  return (
    <PublicProfileClient
      initialProfile={data.profile}
      years={data.years}
      preferences={data.preferences}
      items={data.items}
      privateBlocked={data.privateBlocked}
      viewerUserId={viewerUserId}
    />
  );
}

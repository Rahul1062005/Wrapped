import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SharedWrappedClient } from "@/components/SharedWrappedClient";
import { getSharedWrappedByToken } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const shared = await getSharedWrappedByToken(token);
  if (!shared) {
    return { title: "Shared Wrapped Not Found" };
  }
  return {
    title: `${shared.owner.displayName}'s ${shared.year} Wrapped`,
    description: `Read-only ${shared.year} Wrapped media archive shared by ${shared.owner.displayName}.`,
  };
}

export default async function SharedWrappedPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const shared = await getSharedWrappedByToken(token);
  if (!shared) {
    notFound();
  }

  return (
    <SharedWrappedClient
      year={shared.year}
      owner={shared.owner}
      items={shared.items}
    />
  );
}

import { NextResponse } from "next/server";
import { getSessionUserId } from "@/lib/auth";
import { updateUserPreferences } from "@/lib/db";
import type { UserPreferences } from "@/lib/types";

export async function PATCH(request: Request) {
  const userId = await getSessionUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      displayName?: string;
      handle?: string;
      bio?: string | null;
      avatarUrl?: string | null;
      isPublic?: boolean;
      activeYear?: number;
      preferences?: Partial<UserPreferences>;
    };

    if (body.avatarUrl !== undefined && body.avatarUrl !== null) {
      if (
        typeof body.avatarUrl !== "string" ||
        (body.avatarUrl.length > 0 &&
          !/^(data:image\/(jpeg|jpg|png|webp);base64,|https?:\/\/)/i.test(
            body.avatarUrl
          )) ||
        body.avatarUrl.length > 250_000
      ) {
        return NextResponse.json(
          { error: "Invalid profile photo (must be an image under 200 KB)." },
          { status: 400 }
        );
      }
    }

    const updated = await updateUserPreferences(userId, body);
    if (!updated) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json({ user: updated });
  } catch (err) {
    const code = (err as Error).message;
    if (code === "INVALID_HANDLE") {
      return NextResponse.json(
        { error: "Handle must be at least 3 letters, numbers, or underscores." },
        { status: 400 }
      );
    }
    if (code === "HANDLE_TAKEN") {
      return NextResponse.json(
        { error: "That @handle is already taken. Try another one." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Failed to save preferences." },
      { status: 500 }
    );
  }
}

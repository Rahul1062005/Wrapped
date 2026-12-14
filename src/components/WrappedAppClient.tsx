"use client";

import { useEffect, useState } from "react";
import type { SafeUser, WrappedItem } from "@/lib/types";
import { AuthScreen } from "./AuthScreen";
import { WrappedDashboard } from "./WrappedDashboard";

interface WrappedAppClientProps {
  initialUser: SafeUser | null;
  initialItems: WrappedItem[];
}

export function WrappedAppClient({
  initialUser,
  initialItems,
}: WrappedAppClientProps) {
  const [user, setUser] = useState<SafeUser | null>(initialUser);
  const [items, setItems] = useState<WrappedItem[]>(initialItems);

  useEffect(() => {
    const root = document.documentElement;
    if (user) {
      root.setAttribute("data-palette", user.preferences.palette);
      root.setAttribute("data-mode", user.preferences.appearance);
    } else {
      root.setAttribute("data-palette", "warm-umber");
      root.setAttribute("data-mode", "dark");
    }
  }, [user]);

  async function handleAuthSuccess(loggedInUser: SafeUser) {
    setUser(loggedInUser);
    try {
      const res = await fetch(`/api/auth/me?year=${loggedInUser.activeYear}`);
      if (res.ok) {
        const data = (await res.json()) as { items?: WrappedItem[] };
        setItems(data.items ?? []);
      }
    } catch {
      setItems([]);
    }
  }

  if (!user) {
    return <AuthScreen onSuccess={handleAuthSuccess} />;
  }

  return (
    <WrappedDashboard
      initialUser={user}
      initialItems={items}
      onLoggedOut={() => {
        setUser(null);
        setItems([]);
      }}
    />
  );
}

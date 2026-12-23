/* Wrapped Service Worker — Native Web Push & Friend Request Actions */

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  if (!event.data) return;

  let data = {};
  try {
    data = event.data.json();
  } catch {
    data = { title: "Wrapped", body: event.data.text() || "New notification" };
  }

  const title = data.title || "Wrapped";
  const isFriendRequest = data.type === "friend_request";
  const actions =
    Array.isArray(data.actions) && data.actions.length > 0
      ? data.actions
      : isFriendRequest
      ? [
          { action: "accept", title: "Accept" },
          { action: "decline", title: "Decline" },
        ]
      : [];

  const options = {
    body: data.body || "",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    tag: data.tag || undefined,
    renotify: Boolean(data.tag),
    requireInteraction: isFriendRequest,
    actions,
    data: {
      url: data.url || "/profile",
      type: data.type || "message",
      requestFromHandle: data.requestFromHandle || null,
    },
  };

  event.waitUntil(self.registration.showNotification(title, options));
});

async function openOrFocusUrl(targetPath) {
  const absoluteUrl = new URL(targetPath || "/profile", self.location.origin).href;
  const allClients = await self.clients.matchAll({
    type: "window",
    includeUncontrolled: true,
  });

  for (const client of allClients) {
    if (client.url.startsWith(self.location.origin) && "focus" in client) {
      try {
        if ("navigate" in client) {
          await client.navigate(absoluteUrl);
        }
        return await client.focus();
      } catch {
        // Fallback to opening a new window
      }
    }
  }

  if (self.clients.openWindow) {
    return self.clients.openWindow(absoluteUrl);
  }
}

self.addEventListener("notificationclick", (event) => {
  const notification = event.notification;
  const data = notification.data || {};
  const action = event.action;

  notification.close();

  // Interactive Accept / Decline directly from the notification popup
  if (
    (action === "accept" || action === "decline") &&
    data.requestFromHandle
  ) {
    event.waitUntil(
      (async () => {
        try {
          const res = await fetch("/api/friends/respond", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              handle: data.requestFromHandle,
              action,
            }),
          });

          if (res.ok) {
            await self.registration.showNotification(
              action === "accept" ? "Friend request accepted" : "Request declined",
              {
                body:
                  action === "accept"
                    ? `You and @${data.requestFromHandle} are now friends on Wrapped!`
                    : `Declined friend request from @${data.requestFromHandle}.`,
                icon: "/icon-192.png",
                badge: "/icon-192.png",
                tag: `freq-done-${data.requestFromHandle}`,
                data: {
                  url:
                    action === "accept"
                      ? `/u/${data.requestFromHandle}`
                      : "/profile?tab=friends",
                },
              }
            );
            return;
          }
        } catch {
          // Fall through to opening the Friends tab so the user can respond manually
        }
        await openOrFocusUrl("/profile?tab=friends");
      })()
    );
    return;
  }

  // Default tap: open the relevant page in Wrapped
  event.waitUntil(openOrFocusUrl(data.url || "/profile"));
});

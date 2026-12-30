/// <reference lib="webworker" />
// Service worker: keeps the app's files on the phone so it opens with no signal,
// and shows notifications sent by the server even when the app is closed.
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from "workbox-precaching";
import { NavigationRoute, registerRoute } from "workbox-routing";

declare const self: ServiceWorkerGlobalScope & {
  __WB_MANIFEST: Array<{ url: string; revision: string | null } | string>;
};

interface PushPayload {
  title?: string;
  body?: string;
  url?: string;
  tag?: string;
}

precacheAndRoute(self.__WB_MANIFEST);
cleanupOutdatedCaches();

// Every page of the app opens from the cached index.html, even offline.
// Order links (/o/<token>) are the customer page, not the app, so the app must not answer them.
registerRoute(new NavigationRoute(createHandlerBoundToURL("index.html"), { denylist: [/^\/o\//, /^\/order\.html/] }));

// A new version waits until the business taps "Update" (components/update-banner.tsx sends this).
self.addEventListener("message", (event) => {
  if ((event.data as { type?: string } | null)?.type === "SKIP_WAITING") void self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let payload: PushPayload = {};
  try {
    payload = event.data?.json() ?? {};
  } catch {
    payload = { body: event.data?.text() };
  }

  event.waitUntil(
    self.registration.showNotification(payload.title || "Chalk", {
      body: payload.body || "Open Chalk to see what's due.",
      icon: "/icon-192.png",
      badge: "/icon-192.png",
      tag: payload.tag,
      data: { url: payload.url || "/" },
    }),
  );
});

// Tapping a notification opens the app at the right screen, reusing an open window if there is one.
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = new URL((event.notification.data as { url?: string } | null)?.url || "/", self.location.origin).href;

  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const open = windows.find((client) => new URL(client.url).origin === self.location.origin);
      if (open) {
        const moved = await open.navigate(target).catch(() => null);
        await (moved ?? open).focus();
        return;
      }
      await self.clients.openWindow(target);
    })(),
  );
});

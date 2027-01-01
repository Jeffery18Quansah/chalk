import { useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useEffect } from "react";

/**
 * When a notification is tapped while the app is already open, the service worker (src/sw.ts)
 * sends the page to open. This goes there and fetches fresh orders, so the new one shows straight away.
 */
export default function NotificationTaps() {
  // hooks
  const router = useRouter();
  const queryClient = useQueryClient();

  // effect
  useEffect(() => {
    const worker = navigator.serviceWorker;
    if (!worker) return;

    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; url?: string } | null;
      if (data?.type !== "OPEN_URL" || !data.url?.startsWith("/")) return;
      void queryClient.invalidateQueries();
      router.history.push(data.url);
    };

    worker.addEventListener("message", onMessage);
    worker.startMessages(); // delivers a message that arrived while the app was still starting
    return () => worker.removeEventListener("message", onMessage);
  }, [router, queryClient]);

  return null;
}

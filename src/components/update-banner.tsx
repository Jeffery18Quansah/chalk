import { useEffect, useRef, useState } from "react";
import { registerSW } from "virtual:pwa-register";

import { Button } from "@/components/ui/button";
import { haptic } from "@/lib/haptics";

/**
 * Sets up offline use, and offers the new version after each deploy.
 * It never reloads by itself, so nobody loses an order they're halfway through typing.
 * Adapted from Circle's UpdateBanner.
 */
export default function UpdateBanner() {
  // state
  const [ready, setReady] = useState(false);

  // hooks
  const update = useRef<((reload?: boolean) => Promise<void>) | undefined>(undefined);

  // effect
  useEffect(() => {
    if (update.current) return;
    update.current = registerSW({
      onNeedRefresh: () => setReady(true),
      onRegisteredSW: (_url, registration) => {
        // An installed app can stay open for days, so also look for a new version each time it's reopened.
        document.addEventListener("visibilitychange", () => {
          if (document.visibilityState === "visible" && navigator.onLine) registration?.update().catch(() => undefined);
        });
      },
    });
  }, []);

  // functions
  const install = () => {
    haptic();
    void update.current?.(true);
  };

  if (!ready) return null;

  return (
    <div role="status" className="fixed inset-x-0 top-0 z-40 mx-auto max-w-md px-4 pt-[calc(env(safe-area-inset-top)+8px)]">
      <div className="flex min-h-14 items-center gap-1 rounded-card bg-ink py-1.5 pr-1.5 pl-4 text-page shadow-[0_12px_28px_-10px_rgb(0_0_0/0.5)]">
        <span className="flex-1 font-semibold">New version ready</span>
        <Button variant="ghost" size="sm" className="text-page" onClick={() => setReady(false)}>
          Later
        </Button>
        <Button size="sm" className="bg-page text-ink active:bg-surface active:text-ink" onClick={install}>
          Update
        </Button>
      </div>
    </div>
  );
}

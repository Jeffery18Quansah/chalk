import { createRootRouteWithContext, Outlet, useRouterState } from "@tanstack/react-router";
import { useQuery, type QueryClient } from "@tanstack/react-query";
import { useEffect, useRef } from "react";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";

import NotificationTaps from "@/components/notification-taps";
import UpdateBanner from "@/components/update-banner";
import { supabaseConfigError } from "@/lib/supabase";
import ConfigError from "@/components/config-error";
import RouteError from "@/components/route-error";
import { Toaster } from "@/components/ui/sonner";
import { profileQueryOptions } from "@/hooks";
import NotFound from "@/components/not-found";
import { applyTheme } from "@/lib/theme";

gsap.registerPlugin(useGSAP);

interface RouterContext {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  errorComponent: RouteError,
  notFoundComponent: NotFound,
});

function RootLayout() {
  // hooks
  const scope = useRef<HTMLDivElement>(null);
  const pathname = useRouterState({ select: (state) => state.location.pathname });

  // effect
  useGSAP(
    () => {
      // Each new screen's content rises in gently. Only <main> moves, so the bottom bar stays still
      // (moving a parent of a fixed bar would make it jump). A screen still loading may not have one yet.
      if (!scope.current?.querySelector("main")) return;

      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("main", { opacity: 0, y: 8, duration: 0.22, ease: "power2.out", clearProps: "opacity,transform" });
      });
      mm.add("(prefers-reduced-motion: reduce)", () => {
        gsap.from("main", { opacity: 0, duration: 0.15, clearProps: "opacity" });
      });
    },
    { scope, dependencies: [pathname] },
  );

  if (supabaseConfigError) return <ConfigError message={supabaseConfigError} />;

  return (
    <div ref={scope}>
      <ThemeSync />
      <UpdateBanner />
      <NotificationTaps />
      <Outlet />
      <Toaster />
    </div>
  );
}

/** Keeps the page in the business's saved theme, also when it changes on another phone. */
function ThemeSync() {
  // hooks
  const { data: profile } = useQuery(profileQueryOptions);

  // variables
  const theme = profile?.theme;

  // effect
  useEffect(() => {
    if (theme) applyTheme(theme);
  }, [theme]);

  return null;
}

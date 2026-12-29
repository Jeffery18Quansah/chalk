import { createRootRouteWithContext, Outlet, useRouterState } from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";
import { useGSAP } from "@gsap/react";
import { useRef } from "react";
import gsap from "gsap";

import { supabaseConfigError } from "@/lib/supabase";
import { Toaster } from "@/components/ui/sonner";
import ConfigError from "@/components/config-error";
import RouteError from "@/components/route-error";
import NotFound from "@/components/not-found";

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
      <Outlet />
      <Toaster />
    </div>
  );
}

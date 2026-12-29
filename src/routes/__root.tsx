import { createRootRouteWithContext, Outlet } from "@tanstack/react-router";
import type { QueryClient } from "@tanstack/react-query";

import { supabaseConfigError } from "@/lib/supabase";
import { Toaster } from "@/components/ui/sonner";
import ConfigError from "@/components/config-error";
import RouteError from "@/components/route-error";

interface RouterContext {
  queryClient: QueryClient;
}

export const Route = createRootRouteWithContext<RouterContext>()({
  component: RootLayout,
  errorComponent: RouteError,
});

function RootLayout() {
  if (supabaseConfigError) return <ConfigError message={supabaseConfigError} />;

  return (
    <>
      <Outlet />
      <Toaster />
    </>
  );
}

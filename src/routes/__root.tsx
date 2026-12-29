import { createRootRoute, Outlet } from "@tanstack/react-router";

import { supabaseConfigError } from "@/lib/supabase";
import ConfigError from "@/components/config-error";

export const Route = createRootRoute({
  component: RootLayout,
});

function RootLayout() {
  if (supabaseConfigError) return <ConfigError message={supabaseConfigError} />;

  return <Outlet />;
}

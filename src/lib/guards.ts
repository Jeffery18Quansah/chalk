import type { QueryClient } from "@tanstack/react-query";
import { redirect } from "@tanstack/react-router";

import { profileQueryOptions } from "@/hooks/use-profile";
import { supabase } from "@/lib/supabase";
import { paths } from "@/paths";

/** For screens that need a set-up business: sends anyone without a profile to First open. */
export async function requireProfile(queryClient: QueryClient) {
  if (!supabase) return; // the root shows "Setup needed" instead

  const profile = await queryClient.ensureQueryData(profileQueryOptions);
  if (!profile) throw redirect({ to: paths.welcome, replace: true });
}

/** For First open and setup: once set up, go to Today instead. */
export async function skipIfSetUp(queryClient: QueryClient) {
  if (!supabase) return;

  const profile = await queryClient.ensureQueryData(profileQueryOptions);
  if (profile) throw redirect({ to: paths.today, replace: true });
}

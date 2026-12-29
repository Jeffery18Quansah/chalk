import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL?.trim();
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();

const missing = [
  !url && "VITE_SUPABASE_URL",
  !key && "VITE_SUPABASE_PUBLISHABLE_KEY",
].filter((name): name is string => Boolean(name));

/** Shown on screen when the keys are missing, so the app never fails silently. */
export const supabaseConfigError =
  missing.length > 0
    ? `Chalk can't reach its database because ${missing.join(" and ")} ${missing.length > 1 ? "are" : "is"} missing. Copy .env.example to .env.local, fill in the values from Supabase, then restart pnpm dev.`
    : null;

/**
 * The one Supabase client for the whole app.
 * It is null when the keys are missing: check supabaseConfigError before using it.
 */
export const supabase = url && key ? createClient(url, key) : null;

/** For services: the client, or a clear error if the keys are missing. */
export function requireSupabase() {
  if (!supabase) throw new Error(supabaseConfigError ?? "Supabase is not set up.");
  return supabase;
}

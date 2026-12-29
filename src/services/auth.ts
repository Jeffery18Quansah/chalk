import { requireSupabase } from "@/lib/supabase";

/**
 * Returns the signed-in user's id, creating a Supabase anonymous user first if there is none.
 * No form: the business can use Chalk straight away, and the server knows whose orders they are.
 */
export async function ensureUserService(): Promise<string> {
  const supabase = requireSupabase();

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (sessionData.session) return sessionData.session.user.id;

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error) throw error;
  if (!data.user) throw new Error("Couldn't create your account.");

  return data.user.id;
}

/** The signed-in user's id. Screens that call this are behind the setup guard, so there is always one. */
export async function getUserIdService(): Promise<string> {
  const supabase = requireSupabase();

  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  if (!data.session) throw new Error("You're signed out. Reopen Chalk to sign in again.");

  return data.session.user.id;
}

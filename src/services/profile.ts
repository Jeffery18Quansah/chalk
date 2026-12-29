import type { ProfileModel, Weekday } from "@/models/profile";
import { requireSupabase } from "@/lib/supabase";

/** The signed-in business's profile, or null if signed out or setup was never saved. */
export async function getProfileService(): Promise<ProfileModel | null> {
  const supabase = requireSupabase();

  const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (!sessionData.session) return null;

  const { data, error } = await supabase.from("profiles").select("*").maybeSingle<ProfileModel>();
  if (error) throw error;

  return data;
}

export interface SaveProfileInput {
  owner_id: string;
  item_word: string;
  details_label: string;
  usual_days: number;
  working_days: Weekday[];
  timezone: string;
}

/** Creates the profile, or overwrites it if an earlier attempt saved but the reply was lost. */
export async function saveProfileService(input: SaveProfileInput): Promise<ProfileModel> {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from("profiles")
    .upsert(input, { onConflict: "owner_id" })
    .select("*")
    .single<ProfileModel>();
  if (error) throw error;

  return data;
}

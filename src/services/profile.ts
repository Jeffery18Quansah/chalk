import type { ProfileModel, Weekday } from "@/models/profile";
import { requireSupabase } from "@/lib/supabase";
import type { TradeId } from "@/lib/trades";
import type { ThemeId } from "@/lib/theme";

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
  trade: TradeId;
  item_word: string;
  details_label: string;
  usual_days: number;
  working_days: Weekday[];
  timezone: string;
  theme: ThemeId;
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

export type ProfileChanges = Partial<
  Pick<
    ProfileModel,
    "business_name" | "trade" | "item_word" | "details_label" | "usual_days" | "working_days" | "max_per_day" | "deposit_minor" | "rush_fee_minor" | "morning_hour" | "evening_hour" | "evening_nudge" | "timezone" | "theme" | "ready_text"
  >
>;

export async function updateProfileService(ownerId: string, changes: ProfileChanges): Promise<ProfileModel> {
  const supabase = requireSupabase();

  const { data, error } = await supabase.from("profiles").update(changes).eq("owner_id", ownerId).select("*").single<ProfileModel>();
  if (error) throw error;

  return data;
}

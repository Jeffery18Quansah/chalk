import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

import { initWebPush, sendPushToSubs } from "./webpush.ts";

/** Tells the business on their phones. Best effort: callers carry on if it fails or keys aren't set up. */
export async function notifyOwner(db: SupabaseClient, ownerId: string, message: { title: string; body: string; tag: string; url?: string }) {
  if (initWebPush()) return; // notification keys aren't set up yet
  const { data: subs } = await db.from("push_subscriptions").select("id, endpoint, p256dh, auth").eq("owner_id", ownerId);
  if (!subs?.length) return;
  await sendPushToSubs(db, subs, { url: "/", ...message });
}

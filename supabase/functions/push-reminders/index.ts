// The morning and evening reminders. pg_cron (migration 0012) calls this every 15 minutes with a
// secret token. For each business with a phone signed up, it checks their local hour and sends at
// most one morning and one evening reminder a day: push_log's unique key blocks a second one.
// Adapted from Circle's push-send.
import { createClient } from "npm:@supabase/supabase-js@2";

import { addOneDay, addedOn, eveningMessage, localDateAndHour, morningMessage, reminderForHour } from "../_shared/reminder-rules.ts";
import type { ReminderKind, ReminderMessage, ReminderProfile } from "../_shared/reminder-rules.ts";
import { initWebPush, sendPushToSubs, type PushSub } from "../_shared/webpush.ts";
import { reply } from "../_shared/http.ts";

// Supabase returns at most 1000 rows per request, so the phone list is read in pages.
const PAGE = 1000;

Deno.serve(async (req) => {
  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  const { data: runner } = await db.from("push_runner").select("token").single();
  if (!runner || req.headers.get("x-run-token") !== runner.token) return reply(401, { error: "not_allowed" });

  const setupProblem = initWebPush();
  if (setupProblem) return reply(502, { error: setupProblem });

  // Every phone, grouped by business.
  const phonesByOwner = new Map<string, PushSub[]>();
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from("push_subscriptions")
      .select("id, owner_id, endpoint, p256dh, auth")
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) return reply(500, { error: "try_again" });
    for (const { owner_id, ...sub } of data) {
      phonesByOwner.set(owner_id, [...(phonesByOwner.get(owner_id) ?? []), sub]);
    }
    if (data.length < PAGE) break;
  }

  const total = { sent: 0, skipped: 0, failed: 0 };
  for (const [ownerId, phones] of phonesByOwner) {
    try {
      const result = await remindOwner(ownerId, phones);
      total[result]++;
    } catch (err) {
      console.error("Reminder failed for", ownerId, err);
      total.failed++;
    }
  }

  return reply(200, total);

  async function remindOwner(ownerId: string, phones: PushSub[]): Promise<"sent" | "skipped" | "failed"> {
    const { data: profile, error } = await db
      .from("profiles")
      .select("morning_hour, evening_hour, evening_nudge, timezone")
      .eq("owner_id", ownerId)
      .maybeSingle<ReminderProfile>();
    if (error) throw error;
    if (!profile) return "skipped";

    const { date: today, hour } = localDateAndHour(profile.timezone);
    const kind = reminderForHour(hour, profile);
    if (!kind) return "skipped";

    const message = kind === "morning" ? await morningFor(ownerId, today) : await eveningFor(ownerId, today, profile.timezone);
    if (!message) return "skipped";

    // Claim today's reminder first. If it's already in the log, it was sent: stop here.
    const claimed = await claim(ownerId, today, kind);
    if (!claimed) return "skipped";

    const res = await sendPushToSubs(db, phones, { ...message, url: "/", tag: `chalk-${kind}` });
    if (res.sent > 0) return "sent";

    // No phone got it: give the claim back so the next run this hour can try again.
    await db.from("push_log").delete().eq("owner_id", ownerId).eq("local_date", today).eq("kind", kind);
    return "failed";
  }

  async function morningFor(ownerId: string, today: string): Promise<ReminderMessage | null> {
    const { data, error } = await db
      .from("orders")
      .select("customer_name, due_on")
      .eq("owner_id", ownerId)
      .eq("status", "to_do")
      .lte("due_on", addOneDay(today)) // late, today and tomorrow
      .order("due_on")
      .limit(PAGE);
    if (error) throw error;
    return morningMessage(data, today);
  }

  async function eveningFor(ownerId: string, today: string, timezone: string): Promise<ReminderMessage | null> {
    // Anything added in the last 26 hours, then checked against the business's own date.
    const since = new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString();
    const [orders, requests] = await Promise.all([
      db.from("orders").select("created_at").eq("owner_id", ownerId).gte("created_at", since).limit(50),
      db.from("order_requests").select("created_at").eq("owner_id", ownerId).gte("created_at", since).limit(50),
    ]);
    if (orders.error) throw orders.error;
    if (requests.error) throw requests.error;
    const times = [...orders.data, ...requests.data].map((row) => row.created_at as string);
    return eveningMessage(addedOn(today, times, timezone));
  }

  /** Writes today's log row. False when it's already there, meaning this reminder was sent. */
  async function claim(ownerId: string, today: string, kind: ReminderKind): Promise<boolean> {
    const { error } = await db.from("push_log").insert({ owner_id: ownerId, local_date: today, kind });
    if (!error) return true;
    if (error.code === "23505") return false; // unique key: already sent today
    throw error;
  }
});

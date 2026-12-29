// The customer order link (/o/<token>). Anyone with the link can call this, so it:
// - only ever returns the business's public details, never orders or requests;
// - checks every field again here, whatever the page already checked;
// - limits how many requests one sender, and one business, can receive in an hour;
// - stores a double tap or retry once (the page sends the same request id).
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

import { checkOrderRequest, linkStandardDate } from "../_shared/order-link-rules.ts";
import { initWebPush, sendPushToSubs } from "../_shared/webpush.ts";
import { preflight, reply } from "../_shared/http.ts";

const PER_SENDER_PER_HOUR = 5;
const PER_BUSINESS_PER_HOUR = 40;
const HOUR_MS = 60 * 60 * 1000;

interface LinkProfile {
  owner_id: string;
  business_name: string | null;
  item_word: string;
  details_label: string;
  usual_days: number;
  working_days: (0 | 1 | 2 | 3 | 4 | 5 | 6)[];
  max_per_day: number | null;
  timezone: string;
  deposit_minor: number | null;
  rush_fee_minor: number | null;
}

function todayIn(timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

async function loadProfile(db: SupabaseClient, token: string): Promise<LinkProfile | null> {
  // Tokens are made by the app: 22 letters and digits. Anything else can't match, so skip the lookup.
  if (!/^[A-Za-z0-9]{16,64}$/.test(token)) return null;
  const { data } = await db
    .from("profiles")
    .select("owner_id, business_name, item_word, details_label, usual_days, working_days, max_per_day, timezone, deposit_minor, rush_fee_minor")
    .eq("order_link_token", token)
    .maybeSingle<LinkProfile>();
  return data;
}

async function standardDateFor(db: SupabaseClient, profile: LinkProfile, today: string): Promise<string> {
  let counts: Record<string, number> = {};
  if (profile.max_per_day !== null) {
    const { data } = await db.from("orders").select("due_on").eq("owner_id", profile.owner_id).eq("status", "to_do").gte("due_on", today);
    for (const row of data ?? []) counts[row.due_on] = (counts[row.due_on] ?? 0) + 1;
  }
  return linkStandardDate({ today, usualDays: profile.usual_days, workingDays: profile.working_days, counts, maxPerDay: profile.max_per_day });
}

async function hash(text: string): Promise<string> {
  const bytes = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join("");
}

async function countSince(db: SupabaseClient, ownerId: string, senderHash?: string): Promise<number> {
  let query = db
    .from("order_requests")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", ownerId)
    .gt("created_at", new Date(Date.now() - HOUR_MS).toISOString());
  if (senderHash) query = query.eq("sender_hash", senderHash);
  const { count } = await query;
  return count ?? 0;
}

/** Tells the business on their phones. Best effort: a request is saved even if this fails. */
async function notifyOwner(db: SupabaseClient, ownerId: string, title: string, body: string, requestId: string) {
  if (initWebPush()) return; // notification keys aren't set up yet
  const { data: subs } = await db.from("push_subscriptions").select("id, endpoint, p256dh, auth").eq("owner_id", ownerId);
  if (!subs?.length) return;
  await sendPushToSubs(db, subs, { title, body, url: "/", tag: `request-${requestId}` });
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return preflight();

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  // ---- The page opening: what to show the customer ----
  if (req.method === "GET") {
    const token = new URL(req.url).searchParams.get("token") ?? "";
    const profile = await loadProfile(db, token);
    if (!profile) return reply(404, { error: "link_off" });

    const today = todayIn(profile.timezone);
    return reply(200, {
      businessName: profile.business_name,
      itemWord: profile.item_word,
      detailsLabel: profile.details_label,
      usualDays: profile.usual_days,
      today,
      standardDate: await standardDateFor(db, profile, today),
      depositMinor: profile.deposit_minor,
      rushFeeMinor: profile.rush_fee_minor,
    });
  }

  if (req.method !== "POST") return reply(405, { error: "bad_request" });

  // ---- The customer sending an order ----
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return reply(400, { error: "bad_request" });

  const profile = await loadProfile(db, typeof body.token === "string" ? body.token : "");
  if (!profile) return reply(404, { error: "link_off" });

  // A hidden field people never see. Bots fill it in; pretend it worked and keep nothing.
  if (typeof body.website === "string" && body.website.trim() !== "") return reply(200, { result: "sent" });

  const today = todayIn(profile.timezone);
  const standardDate = await standardDateFor(db, profile, today);
  const checked = checkOrderRequest(body, { today, standardDate });
  if (!checked.ok) return reply(400, { error: "invalid", fields: checked.errors });
  const request = checked.value;

  // Already stored (a double tap, or a retry after a lost reply): say it worked again.
  const { data: existing } = await db.from("order_requests").select("id, needed_by").eq("id", request.requestId).maybeSingle();
  if (existing) return reply(200, { result: "sent", neededBy: existing.needed_by });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const senderHash = await hash(`${ip}|${profile.owner_id}`);
  if ((await countSince(db, profile.owner_id, senderHash)) >= PER_SENDER_PER_HOUR) return reply(429, { error: "too_many" });
  if ((await countSince(db, profile.owner_id)) >= PER_BUSINESS_PER_HOUR) return reply(429, { error: "too_many" });

  const { error } = await db.from("order_requests").insert({
    id: request.requestId,
    owner_id: profile.owner_id,
    customer_name: request.customerName,
    phone: request.phone,
    item: request.item || null,
    details: request.details || null,
    speed: request.speed,
    needed_by: request.neededBy,
    deposit_minor: profile.deposit_minor,
    rush_fee_minor: request.speed === "rush" ? profile.rush_fee_minor : null,
    sender_hash: senderHash,
  });
  // 23505: the same id arrived twice at once. The first one was stored, so this one worked too.
  if (error && error.code !== "23505") return reply(500, { error: "try_again" });

  const what = request.item || profile.item_word;
  await notifyOwner(
    db,
    profile.owner_id,
    "New order from your link",
    `${request.customerName}: ${what}${request.speed === "rush" ? " (rush)" : ""}. Open Chalk to confirm it.`,
    request.requestId,
  ).catch(() => undefined);

  return reply(200, { result: "sent", neededBy: request.neededBy });
});

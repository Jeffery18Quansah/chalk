// The customer order link (/o/<token>). Anyone with the link can call this, so it:
// - only answers for a link that is on and hasn't passed its end date (migration 0013);
// - only ever returns the business's public details, never orders or requests;
// - checks every field again here, whatever the page already checked;
// - limits how many requests one sender, and one business, can receive in an hour;
// - stores a double tap or retry once (the page sends the same request id);
// - when the business has a payout account and a deposit, sends the customer to Paystack to pay it,
//   and the order is only added (and the business told) once the payment succeeds.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

import { depositReference, placeholderEmail, requestIdFromReference, returnAddress } from "../_shared/deposit-rules.ts";
import { checkOrderRequest, itemsSummary, linkIsOpen, linkStandardDate, orderAmounts, priceOrder } from "../_shared/order-link-rules.ts";
import type { FieldErrors, LinkItem } from "../_shared/order-link-rules.ts";
import { preflight, reply } from "../_shared/http.ts";
import { checkDeposit } from "../_shared/deposit.ts";
import { notifyOwner } from "../_shared/notify.ts";
import { paystack } from "../_shared/paystack.ts";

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
  theme: string;
}

function todayIn(timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

/** One of the business's order links (migration 0013), with the business it belongs to. */
interface OrderLink {
  title: string;
  description: string | null;
  photo_paths: string[];
  is_main: boolean;
  is_on: boolean;
  ends_on: string | null;
  items: LinkItem[];
  /** This link's own amounts (migration 0015). */
  deposit_minor: number | null;
  rush_fee_minor: number | null;
  profile: LinkProfile;
}

const profileColumns = "owner_id, business_name, item_word, details_label, usual_days, working_days, max_per_day, timezone, theme";

/** The link for a token, whether or not it is open. Null when no link has it, "error" when the database couldn't be read. */
async function loadLink(db: SupabaseClient, token: string): Promise<OrderLink | null | "error"> {
  // Tokens are random letters and digits. Anything else can't match, so skip the lookup.
  if (!/^[A-Za-z0-9]{16,64}$/.test(token)) return null;
  const { data, error } = await db
    .from("order_links")
    .select(`title, description, photo_paths, is_main, is_on, ends_on, items, deposit_minor, rush_fee_minor, profile:profiles!inner(${profileColumns})`)
    .eq("token", token)
    .maybeSingle<OrderLink>();
  if (error) {
    // Not "link is off": a server problem must not look like the business turned their link off.
    console.error("Could not read an order link", error.message);
    return "error";
  }
  return data;
}

/** Short-lived addresses for the link's photos, which sit in the private photo bucket. */
async function photoUrlsFor(db: SupabaseClient, paths: string[]): Promise<string[]> {
  if (paths.length === 0) return [];
  const { data, error } = await db.storage.from("order-photos").createSignedUrls(paths, 6 * 60 * 60);
  if (error) return []; // the page still works without its photos
  return data.flatMap((item) => (item.signedUrl ? [item.signedUrl] : []));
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

/** The business's payout account, if this link's pay to book amount can be paid online. */
async function payoutFor(db: SupabaseClient, link: OrderLink): Promise<string | null> {
  if (!link.deposit_minor) return null;
  const { data } = await db.from("payout_accounts").select("subaccount_code").eq("owner_id", link.profile.owner_id).maybeSingle();
  return data?.subaccount_code ?? null;
}

/** Starts a Paystack checkout for the request's deposit. Returns the page to send the customer to. */
async function startPayment(db: SupabaseClient, req: Request, token: string, requestId: string, amountMinor: number, subaccount: string, label: string) {
  const origin = Deno.env.get("SITE_URL") || req.headers.get("origin") || "";
  const page = returnAddress(origin, token);
  if (!page) return null;

  const reference = depositReference(requestId);
  await db.from("order_requests").update({ payment_status: "pending", payment_reference: reference }).eq("id", requestId).neq("payment_status", "paid");

  const started = await paystack<{ authorization_url: string }>("/transaction/initialize", {
    body: {
      email: placeholderEmail(requestId),
      amount: amountMinor,
      currency: "GHS",
      reference,
      subaccount,
      bearer: "subaccount", // Paystack's fee comes out of the business's share; Chalk keeps nothing
      channels: ["mobile_money", "card"],
      callback_url: page, // Paystack adds ?reference=...
      metadata: { cancel_action: page, custom_fields: [{ display_name: "Order", variable_name: "order", value: label }] },
    },
  });
  if (!started.ok || !started.data?.authorization_url) {
    console.error("Paystack refused the checkout", started.status, started.message);
    return null;
  }
  return started.data.authorization_url;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return preflight();

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });

  if (req.method === "GET") {
    const params = new URL(req.url).searchParams;
    const link = await loadLink(db, params.get("token") ?? "");
    if (link === "error") return reply(503, { error: "try_again" });
    if (!link) return reply(404, { error: "link_off" });
    const { profile } = link;
    const today = todayIn(profile.timezone);

    // ---- Back from Paystack (answered even if the link closed since: they may already have paid): did the deposit go through? ----
    const reference = params.get("reference");
    if (reference) {
      const requestId = requestIdFromReference(reference);
      const { data: request } = requestId
        ? await db.from("order_requests").select("id, owner_id, needed_by").eq("id", requestId).maybeSingle()
        : { data: null };
      if (!request || request.owner_id !== profile.owner_id) return reply(404, { error: "unknown_payment" });
      const outcome = await checkDeposit(db, reference).catch(() => "pending" as const);
      return reply(200, { result: outcome, requestId: request.id, neededBy: request.needed_by });
    }

    // ---- The page opening: what to show the customer ----
    if (!linkIsOpen(link, today)) return reply(404, { error: "link_off" });
    return reply(200, {
      // The main link is for any order, so it shows no name of its own.
      link: { title: link.is_main ? null : link.title, description: link.description, photoUrls: await photoUrlsFor(db, link.photo_paths), items: link.items },
      businessName: profile.business_name,
      itemWord: profile.item_word,
      detailsLabel: profile.details_label,
      usualDays: profile.usual_days,
      today,
      standardDate: await standardDateFor(db, profile, today),
      depositMinor: link.deposit_minor,
      rushFeeMinor: link.rush_fee_minor,
      paysOnline: Boolean(await payoutFor(db, link)),
      theme: profile.theme,
    });
  }

  if (req.method !== "POST") return reply(405, { error: "bad_request" });

  // ---- The customer sending an order ----
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return reply(400, { error: "bad_request" });

  const token = typeof body.token === "string" ? body.token : "";
  const link = await loadLink(db, token);
  if (link === "error") return reply(503, { error: "try_again" });
  if (!link) return reply(404, { error: "link_off" });
  const { profile } = link;
  const today = todayIn(profile.timezone);
  if (!linkIsOpen(link, today)) return reply(404, { error: "link_off" });

  // A hidden field people never see. Bots fill it in; pretend it worked and keep nothing.
  if (typeof body.website === "string" && body.website.trim() !== "") return reply(200, { result: "sent" });

  const standardDate = await standardDateFor(db, profile, today);
  // A link with items: price what was picked from the link's own prices, and name the order after it.
  const priced = link.items.length > 0 ? priceOrder(link.items, body.items) : null;
  const checked = checkOrderRequest(priced?.ok ? { ...body, item: itemsSummary(priced.lines) } : body, { today, standardDate });
  const fields: FieldErrors = checked.ok ? {} : { ...checked.errors };
  if (priced) delete fields.item; // the item list replaces "What would you like?"
  if (priced && !priced.ok) fields.items = priced.error;
  if (!checked.ok || Object.keys(fields).length > 0) return reply(400, { error: "invalid", fields });
  const request = checked.value;
  const { totalMinor, payNowMinor } = orderAmounts({
    itemsMinor: priced?.ok ? priced.itemsMinor : null,
    speed: request.speed,
    rushFeeMinor: link.rush_fee_minor,
    depositMinor: link.deposit_minor,
  });
  const subaccount = await payoutFor(db, link);
  const label = `${request.customerName}: ${request.item || profile.item_word}`.slice(0, 100);

  // Already stored (a double tap, a retry after a lost reply, or "Pay now" again after leaving Paystack).
  const { data: existing } = await db
    .from("order_requests")
    .select("id, owner_id, needed_by, payment_status, deposit_minor")
    .eq("id", request.requestId)
    .maybeSingle();
  if (existing) {
    if (existing.owner_id !== profile.owner_id) return reply(400, { error: "bad_request" });
    if (existing.payment_status === "pending" && existing.deposit_minor && subaccount) {
      const url = await startPayment(db, req, token, existing.id, existing.deposit_minor, subaccount, label);
      return url ? reply(200, { result: "pay", url }) : reply(502, { error: "try_again" });
    }
    return reply(200, { result: "sent", neededBy: existing.needed_by, paid: existing.payment_status === "paid" });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const senderHash = await hash(`${ip}|${profile.owner_id}`);
  if ((await countSince(db, profile.owner_id, senderHash)) >= PER_SENDER_PER_HOUR) return reply(429, { error: "too_many" });
  if ((await countSince(db, profile.owner_id)) >= PER_BUSINESS_PER_HOUR) return reply(429, { error: "too_many" });

  const paysOnline = Boolean(subaccount && payNowMinor);
  const { error } = await db.from("order_requests").insert({
    id: request.requestId,
    owner_id: profile.owner_id,
    customer_name: request.customerName,
    phone: request.phone,
    item: request.item || null,
    details: request.details || null,
    speed: request.speed,
    needed_by: request.neededBy,
    deposit_minor: payNowMinor,
    items: priced?.ok ? priced.lines : null,
    total_minor: totalMinor,
    rush_fee_minor: request.speed === "rush" ? link.rush_fee_minor : null,
    sender_hash: senderHash,
    // Hidden from the business until the deposit is paid.
    payment_status: paysOnline ? "pending" : "none",
  });
  // 23505: the same id arrived twice at once. The first one was stored, so this one worked too.
  if (error && error.code !== "23505") return reply(500, { error: "try_again" });

  if (paysOnline) {
    const url = await startPayment(db, req, token, request.requestId, payNowMinor!, subaccount!, label);
    return url ? reply(200, { result: "pay", url }) : reply(502, { error: "try_again" });
  }

  await notifyOwner(db, profile.owner_id, {
    title: "New order from your link",
    body: `${label}${request.speed === "rush" ? " (rush)" : ""}. Tap to accept it.`,
    url: "/", // link requests wait on Today, where they are accepted
    tag: `request-${request.requestId}`,
  }).catch(() => undefined);

  return reply(200, { result: "sent", neededBy: request.neededBy });
});

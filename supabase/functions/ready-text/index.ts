// Texts the customer that their order is ready. The app calls this as soon as an order is marked ready.
//   POST { orderId }  (signed-in business only) → 202 { result: "queued" } | 200 { result: "off" | "not_set_up" | "no_phone" | "already" }
// The text waits UNDO_WINDOW_MS first: the app offers Undo for 6 seconds, so the order is checked again
// before sending and nothing goes out if it was moved back. The wait runs on the server, so closing the
// app straight after tapping Ready doesn't stop the text.
import { createClient, type SupabaseClient } from "npm:@supabase/supabase-js@2";

import { readyMessage, toInternationalPhone } from "../_shared/ready-text-rules.ts";
import { sendSms, smsConfigured } from "../_shared/sms.ts";
import { preflight, reply } from "../_shared/http.ts";

declare const EdgeRuntime: { waitUntil(promise: Promise<unknown>): void };

const UNDO_WINDOW_MS = 10_000; // a little longer than the app's 6-second Undo toast

interface ReadyOrder {
  id: string;
  owner_id: string;
  status: string;
  customer_name: string;
  item: string | null;
  phone: string | null;
  ready_text_status: string | null;
}

/** After the Undo window: still ready and not texted yet? Then claim it, send, and record what happened. */
async function sendWhenStillReady(db: SupabaseClient, orderId: string, to: string, message: string) {
  await new Promise((resolve) => setTimeout(resolve, UNDO_WINDOW_MS));

  // Claiming and checking in one update means two taps (or Ready → Undo → Ready) can only send once.
  // A text that failed, or had no number to go to, may be tried again (the number may have been added since).
  const { data: claimed, error } = await db
    .from("orders")
    .update({ ready_text_at: new Date().toISOString(), ready_text_status: null })
    .eq("id", orderId)
    .eq("status", "ready")
    .or("ready_text_status.is.null,ready_text_status.in.(failed,no_phone)")
    .select("id");
  if (error) return console.error("Could not claim the order for its ready text", error.message);
  if (!claimed?.length) return; // undone, already texted, or deleted

  const result = await sendSms(to, message);
  if (!result.sent) console.error("Ready text not sent", orderId, result.detail);
  await db.from("orders").update({ ready_text_status: result.sent ? "sent" : "failed" }).eq("id", orderId);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return preflight();
  if (req.method !== "POST") return reply(405, { error: "bad_request" });

  const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
    auth: { persistSession: false },
  });
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const {
    data: { user },
  } = await db.auth.getUser(token);
  if (!user) return reply(401, { error: "sign_in_first" });

  const body = (await req.json().catch(() => ({}))) as { orderId?: unknown };
  const orderId = typeof body.orderId === "string" ? body.orderId : "";
  if (!/^[0-9a-f-]{36}$/i.test(orderId)) return reply(400, { error: "bad_request" });

  // Only the business's own order.
  const { data: order } = await db
    .from("orders")
    .select("id, owner_id, status, customer_name, item, phone, ready_text_status")
    .eq("id", orderId)
    .eq("owner_id", user.id)
    .maybeSingle<ReadyOrder>();
  if (!order) return reply(404, { error: "not_found" });
  if (order.ready_text_status === "sent") return reply(200, { result: "already" });

  const { data: profile } = await db.from("profiles").select("business_name, item_word, ready_text").eq("owner_id", user.id).maybeSingle();
  if (!profile?.ready_text) return reply(200, { result: "off" });
  if (!smsConfigured()) {
    console.error("Ready texts are on but AFRICASTALKING_API_KEY or AFRICASTALKING_USERNAME is not set");
    return reply(200, { result: "not_set_up" });
  }

  const to = toInternationalPhone(order.phone);
  if (!to) {
    await db.from("orders").update({ ready_text_status: "no_phone" }).eq("id", orderId).or("ready_text_status.is.null,ready_text_status.neq.sent");
    return reply(200, { result: "no_phone" });
  }

  const message = readyMessage({
    customerName: order.customer_name,
    item: order.item,
    itemWord: profile.item_word ?? "Order",
    businessName: profile.business_name,
  });
  EdgeRuntime.waitUntil(sendWhenStillReady(db, orderId, to, message));
  return reply(202, { result: "queued" });
});

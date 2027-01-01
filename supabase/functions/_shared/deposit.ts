import type { SupabaseClient } from "npm:@supabase/supabase-js@2";

import { requestIdFromReference } from "./deposit-rules.ts";
import { paystack } from "./paystack.ts";
import { notifyOwner } from "./notify.ts";

export type DepositOutcome = "paid" | "pending" | "failed" | "unknown";

function cedis(minor: number): string {
  return `GH₵${(minor / 100).toFixed(minor % 100 === 0 ? 0 : 2)}`;
}

/**
 * Counts a successful Paystack payment: adds the order with its deposit paid (complete_paid_request in 0007).
 * Safe to run twice, from the page and the webhook: the business is only notified the first time.
 */
export async function completeDeposit(db: SupabaseClient, reference: string, amountMinor: number, currency: string): Promise<boolean> {
  const requestId = requestIdFromReference(reference);
  if (!requestId) return false;

  const { data, error } = await db.rpc("complete_paid_request", {
    p_request_id: requestId,
    p_reference: reference,
    p_amount_minor: amountMinor,
    p_currency: currency,
  });
  if (error) throw error;
  const row = (data as { order_id: string; newly: boolean }[] | null)?.[0];
  if (!row) return false;

  if (row.newly) {
    const { data: request } = await db.from("order_requests").select("owner_id, customer_name, item, speed").eq("id", requestId).single();
    if (request) {
      await notifyOwner(db, request.owner_id, {
        title: "New paid order",
        body: `${request.customer_name} paid ${cedis(amountMinor)} up front${request.speed === "rush" ? " (rush)" : ""}. Tap to see the order.`,
        tag: `request-${requestId}`,
        url: `/orders/${row.order_id}`,
      }).catch(() => undefined);
    }
  }
  return true;
}

/** Asks Paystack how a payment went (when the customer comes back to the page), and counts it if it succeeded. */
export async function checkDeposit(db: SupabaseClient, reference: string): Promise<DepositOutcome> {
  if (!requestIdFromReference(reference)) return "unknown";

  const result = await paystack<{ status: string; amount: number; currency: string }>(`/transaction/verify/${encodeURIComponent(reference)}`);
  if (!result.ok || !result.data) return result.status === 400 || result.status === 404 ? "failed" : "pending";

  if (result.data.status === "success") {
    return (await completeDeposit(db, reference, result.data.amount, result.data.currency)) ? "paid" : "failed";
  }
  if (["failed", "abandoned", "reversed"].includes(result.data.status)) return "failed";
  return "pending"; // e.g. a mobile money prompt still waiting on their phone
}

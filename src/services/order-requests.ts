import type { OrderRequestModel } from "@/models/order-request";
import type { OrderModel } from "@/models/order";
import { requireSupabase } from "@/lib/supabase";

/** Requests from the order link that haven't been accepted or declined yet, oldest first. */
export async function getOpenRequestsService(): Promise<OrderRequestModel[]> {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from("order_requests")
    .select("*")
    .is("handled_at", null)
    // Waiting for the customer to pay the deposit: not a real request yet (see migration 0007).
    .neq("payment_status", "pending")
    .order("created_at", { ascending: true })
    .returns<OrderRequestModel[]>();
  if (error) throw error;

  return data;
}

/** Turns a request into an order, in one step on the server (see accept_order_request in migration 0006). */
export async function acceptRequestService(requestId: string): Promise<OrderModel> {
  const supabase = requireSupabase();

  const { data, error } = await supabase.rpc("accept_order_request", { p_request_id: requestId }).single<OrderModel>();
  if (error) throw error;

  return data;
}

export async function declineRequestService(requestId: string): Promise<void> {
  const supabase = requireSupabase();

  const { error } = await supabase
    .from("order_requests")
    .update({ handled_at: new Date().toISOString(), outcome: "declined" })
    .eq("id", requestId)
    .is("handled_at", null);
  if (error) throw error;
}

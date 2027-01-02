import type { OrderLinkChanges, OrderLinkModel } from "@/models/order-link";
import { makeLinkToken } from "@/lib/order-link";
import { requireSupabase } from "@/lib/supabase";

/** The business's links: the main one first, then the newest. */
export async function getOrderLinksService(): Promise<OrderLinkModel[]> {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from("order_links")
    .select("*")
    .order("is_main", { ascending: false })
    .order("created_at", { ascending: false })
    .returns<OrderLinkModel[]>();
  if (error) throw error;

  // Before migration 0014 runs, links have no items column yet.
  return data.map((link) => ({ ...link, items: link.items ?? [] }));
}

/** A new link, on straight away, with its own random address. */
export async function createOrderLinkService(link: OrderLinkChanges): Promise<OrderLinkModel> {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from("order_links")
    .insert({ ...link, token: makeLinkToken() })
    .select("*")
    .single<OrderLinkModel>();
  if (error) throw error;

  return data;
}

export async function updateOrderLinkService(linkId: string, changes: Partial<OrderLinkChanges> & { is_on?: boolean }): Promise<OrderLinkModel> {
  const supabase = requireSupabase();

  const { data, error } = await supabase.from("order_links").update(changes).eq("id", linkId).select("*").single<OrderLinkModel>();
  if (error) throw error;

  return data;
}

/** Deletes a link. Orders that came through it stay. The main link can't be deleted (migration 0013). */
export async function deleteOrderLinkService(linkId: string): Promise<void> {
  const supabase = requireSupabase();

  const { error } = await supabase.from("order_links").delete().eq("id", linkId);
  if (error) throw error;
}

import type { NewOrderModel, OrderModel, OrderStatus } from "@/models/order";
import { requireSupabase } from "@/lib/supabase";

const photoBucket = "order-photos";

/** Uploads a shrunk photo to the owner's folder and returns its path in the bucket. */
export async function uploadOrderPhotoService(ownerId: string, photo: Blob): Promise<string> {
  const supabase = requireSupabase();
  const path = `${ownerId}/${crypto.randomUUID()}.jpg`;

  const { error } = await supabase.storage.from(photoBucket).upload(path, photo, { contentType: "image/jpeg" });
  if (error) throw error;

  return path;
}

/** Removes a photo, e.g. when its order failed to save or the photo was replaced. */
export async function deleteOrderPhotoService(path: string): Promise<void> {
  const supabase = requireSupabase();

  const { error } = await supabase.storage.from(photoBucket).remove([path]);
  if (error) throw error;
}

/** Short-lived links for private photos, keyed by path. Photos that fail are left out. */
export async function getPhotoUrlsService(paths: string[]): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const supabase = requireSupabase();

  const { data, error } = await supabase.storage.from(photoBucket).createSignedUrls(paths, 60 * 60);
  if (error) throw error;

  const urls: Record<string, string> = {};
  for (const item of data) if (item.path && item.signedUrl) urls[item.path] = item.signedUrl;

  return urls;
}

export async function createOrderService(order: NewOrderModel): Promise<OrderModel> {
  const supabase = requireSupabase();

  const { data, error } = await supabase.from("orders").insert(order).select("*").single<OrderModel>();
  if (error) throw error;

  return data;
}

export async function updateOrderService(id: string, changes: Partial<NewOrderModel>): Promise<OrderModel> {
  const supabase = requireSupabase();

  const { data, error } = await supabase.from("orders").update(changes).eq("id", id).select("*").single<OrderModel>();
  if (error) throw error;

  return data;
}

/** The fields that change with each status, so ready_at and delivered_at always match it. */
export function statusChanges(status: OrderStatus): Pick<OrderModel, "status"> & Partial<Pick<OrderModel, "ready_at" | "delivered_at">> {
  const now = new Date().toISOString();
  if (status === "to_do") return { status, ready_at: null, delivered_at: null };
  if (status === "ready") return { status, ready_at: now, delivered_at: null };
  if (status === "delivered") return { status, delivered_at: now };
  return { status };
}

export async function setOrderStatusService(id: string, status: OrderStatus): Promise<OrderModel> {
  const supabase = requireSupabase();

  const { data, error } = await supabase.from("orders").update(statusChanges(status)).eq("id", id).select("*").single<OrderModel>();
  if (error) throw error;

  return data;
}

/**
 * Asks the server to text the customer that their order is ready. The server waits out the Undo window and
 * checks the order is still ready before sending, so this is called straight after marking ready.
 * A text is a nice extra: if this fails, marking ready still worked, so failures are ignored.
 */
export async function sendReadyTextService(orderId: string): Promise<void> {
  const supabase = requireSupabase();

  await supabase.functions.invoke("ready-text", { body: { orderId } }).catch(() => undefined);
}

/** Everything still to do or ready: what Today needs. */
export async function getOpenOrdersService(): Promise<OrderModel[]> {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from("orders")
    .select("*")
    .in("status", ["to_do", "ready"])
    .order("due_on")
    .returns<OrderModel[]>();
  if (error) throw error;

  return data;
}

export async function getOrderService(id: string): Promise<OrderModel | null> {
  const supabase = requireSupabase();

  const { data, error } = await supabase.from("orders").select("*").eq("id", id).maybeSingle<OrderModel>();
  if (error) throw error;

  return data;
}

export type OrdersFilter = "to_do" | "ready" | "delivered";

/** The Orders screen: one status, optionally matching a search. Delivered shows the latest 200. */
export async function getOrdersService(filter: OrdersFilter, search: string): Promise<OrderModel[]> {
  const supabase = requireSupabase();

  let query = supabase.from("orders").select("*").eq("status", filter);

  // Commas, brackets and % have meaning in the filter syntax, so they're dropped from the search.
  const term = search.replace(/[,()%*\\]/g, " ").trim();
  if (term) {
    query = query.or(`customer_name.ilike.*${term}*,item.ilike.*${term}*,phone.ilike.*${term}*,details.ilike.*${term}*`);
  }

  if (filter === "to_do") query = query.order("due_on").order("created_at");
  if (filter === "ready") query = query.order("ready_at", { ascending: false });
  if (filter === "delivered") query = query.order("delivered_at", { ascending: false }).limit(200);

  const { data, error } = await query.returns<OrderModel[]>();
  if (error) throw error;

  return data;
}

/** Every order, newest first, for the CSV export. */
export async function getAllOrdersService(): Promise<OrderModel[]> {
  const supabase = requireSupabase();

  const { data, error } = await supabase.from("orders").select("*").order("created_at", { ascending: false }).returns<OrderModel[]>();
  if (error) throw error;

  return data;
}

/** How many unfinished orders are due on each date from `fromDate` on, e.g. { "2026-12-30": 2 }. */
export async function getDueCountsService(fromDate: string): Promise<Record<string, number>> {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from("orders")
    .select("due_on")
    .eq("status", "to_do")
    .gte("due_on", fromDate)
    .returns<Pick<OrderModel, "due_on">[]>();
  if (error) throw error;

  const counts: Record<string, number> = {};
  for (const row of data) counts[row.due_on] = (counts[row.due_on] ?? 0) + 1;

  return counts;
}

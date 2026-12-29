import type { NewOrderModel, OrderModel } from "@/models/order";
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

/** Removes a photo, e.g. when its order failed to save. */
export async function deleteOrderPhotoService(path: string): Promise<void> {
  const supabase = requireSupabase();

  const { error } = await supabase.storage.from(photoBucket).remove([path]);
  if (error) throw error;
}

export async function createOrderService(order: NewOrderModel): Promise<OrderModel> {
  const supabase = requireSupabase();

  const { data, error } = await supabase.from("orders").insert(order).select("*").single<OrderModel>();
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

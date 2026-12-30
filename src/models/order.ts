export type OrderSpeed = "standard" | "rush";

export type OrderStatus = "to_do" | "ready" | "delivered" | "cancelled";

export type OrderSource =
  | "snapchat"
  | "whatsapp"
  | "instagram"
  | "tiktok"
  | "call"
  | "in_person"
  | "link"
  | "other";

/** One row of the orders table. Dates are "YYYY-MM-DD" strings; money is in pesewas. */
export interface OrderModel {
  id: string;
  owner_id: string;
  customer_name: string;
  item: string | null;
  speed: OrderSpeed;
  status: OrderStatus;
  source: OrderSource;
  ordered_on: string;
  due_on: string;
  /** Storage paths of up to 4 photos. The first is the cover shown in lists. */
  photo_paths: string[];
  phone: string | null;
  details: string | null;
  notes: string | null;
  price_minor: number | null;
  paid_minor: number | null;
  ready_at: string | null;
  delivered_at: string | null;
  /** The "your order is ready" text to the customer (see supabase/functions/ready-text). */
  ready_text_at: string | null;
  ready_text_status: "sent" | "failed" | "no_phone" | null;
  created_at: string;
  updated_at: string;
}

/** What the app sends to add an order. owner_id, status and timestamps are filled in by the database. */
export type NewOrderModel = Pick<
  OrderModel,
  | "customer_name"
  | "item"
  | "speed"
  | "source"
  | "ordered_on"
  | "due_on"
  | "photo_paths"
  | "phone"
  | "details"
  | "notes"
  | "price_minor"
  | "paid_minor"
>;

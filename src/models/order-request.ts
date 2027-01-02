import type { PricedLine } from "../../supabase/functions/_shared/order-link-rules";
import type { OrderSpeed } from "./order";

/** One row of order_requests: an order a customer sent through the order link, waiting to be accepted. */
export interface OrderRequestModel {
  id: string;
  owner_id: string;
  customer_name: string;
  phone: string;
  item: string | null;
  details: string | null;
  speed: OrderSpeed;
  needed_by: string;
  deposit_minor: number | null;
  rush_fee_minor: number | null;
  created_at: string;
  handled_at: string | null;
  outcome: "accepted" | "declined" | null;
  order_id: string | null;
  payment_status: "none" | "pending" | "paid";
  /** What the customer picked on a link with items, priced by the server (migration 0014). */
  items: PricedLine[] | null;
  /** The items plus the rush fee. Becomes the order price when accepted. */
  total_minor: number | null;
}

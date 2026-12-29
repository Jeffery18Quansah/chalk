import type { OrderModel } from "@/models/order";

import { sourceLabel } from "./sources";
import { toCsv } from "./csv";

const statusLabels = { to_do: "To do", ready: "Ready", delivered: "Delivered", cancelled: "Cancelled" };

function cedis(minor: number | null): string | null {
  return minor === null ? null : (minor / 100).toFixed(2);
}

/** Every order as a spreadsheet, one row each. Money is in cedis. */
export function ordersToCsv(orders: OrderModel[], itemWord: string): string {
  return toCsv([
    ["Customer", "Item", "Status", "Speed", "Ordered", "Due", "Ready at", "Delivered at", "Where", "Phone", "Details", "Notes", "Price (GH₵)", "Paid (GH₵)"],
    ...orders.map((order) => [
      order.customer_name,
      order.item || itemWord,
      statusLabels[order.status],
      order.speed === "rush" ? "Rush" : "Standard",
      order.ordered_on,
      order.due_on,
      order.ready_at,
      order.delivered_at,
      sourceLabel(order.source),
      order.phone,
      order.details,
      order.notes,
      cedis(order.price_minor),
      cedis(order.paid_minor),
    ]),
  ]);
}

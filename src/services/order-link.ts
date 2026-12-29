import type { OrderLinkInfoModel, OrderRequestInput, SendOrderResult } from "@/models/order-link";

// The order page talks to one Edge Function with plain fetch, not the Supabase client:
// the page stays small for a customer on a weak signal, and it never signs anyone in.
const functionUrl = `${import.meta.env.VITE_SUPABASE_URL?.trim() ?? ""}/functions/v1/order-link`;
const headers = { apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() ?? "", "Content-Type": "application/json" };

/** Thrown when the link has been switched off or never existed. */
export class LinkOffError extends Error {
  constructor() {
    super("This order link is switched off.");
  }
}

export async function getOrderLinkService(token: string): Promise<OrderLinkInfoModel> {
  const res = await fetch(`${functionUrl}?token=${encodeURIComponent(token)}`, { headers });
  if (res.status === 404) throw new LinkOffError();
  if (!res.ok) throw new Error("Couldn't open this order page.");
  return res.json();
}

/** Sends the order. Network failures throw; everything the server says comes back as a result. */
export async function sendOrderRequestService(input: OrderRequestInput): Promise<SendOrderResult> {
  const res = await fetch(functionUrl, { method: "POST", headers, body: JSON.stringify(input) });
  const body = await res.json().catch(() => ({}));

  if (res.ok) return { result: "sent", neededBy: body.neededBy };
  if (res.status === 400 && body.error === "invalid") return { result: "invalid", fields: body.fields ?? {} };
  if (res.status === 404) return { result: "link_off" };
  if (res.status === 429) return { result: "too_many" };
  return { result: "try_again" };
}

import type { FieldErrors, LinkItem, OrderRequestFields } from "../../supabase/functions/_shared/order-link-rules";

/** What the order link shows a customer. Only public details: never orders or requests. */
export interface OrderLinkInfoModel {
  link: {
    /** The link's own name, e.g. "December Ankara set". Null on the main link. */
    title: string | null;
    description: string | null;
    /** Short-lived addresses for its photos. */
    photoUrls: string[];
    /** Items with prices to pick from. Empty: the customer types what they would like. */
    items: LinkItem[];
  };
  businessName: string | null;
  itemWord: string;
  detailsLabel: string;
  usualDays: number;
  today: string;
  /** When a standard order sent now would be ready. */
  standardDate: string;
  depositMinor: number | null;
  rushFeeMinor: number | null;
  /** The deposit is paid online with Paystack before the order goes through. */
  paysOnline: boolean;
  /** The business's colour theme (see src/lib/theme.ts). */
  theme: string;
}

/** What the customer sends. `website` is a hidden trap field that people leave empty. */
export interface OrderRequestInput extends OrderRequestFields {
  token: string;
  website: string;
  /** On a link with items: how many of each, by item id. */
  items?: { id: string; quantity: number }[];
}

export type SendOrderResult =
  | { result: "sent"; neededBy: string }
  | { result: "pay"; url: string }
  | { result: "invalid"; fields: FieldErrors }
  | { result: "link_off" }
  | { result: "too_many" }
  | { result: "try_again" };

/** After coming back from Paystack. */
export type PaymentCheckResult = { result: "paid" | "pending" | "failed"; requestId: string; neededBy: string } | { result: "unknown" };

export type { FieldErrors, LinkItem };

/** One row of order_links (migration 0013): a link the business shares. */
export interface OrderLinkModel {
  id: string;
  owner_id: string;
  /** The part after /o/ in the address. */
  token: string;
  title: string;
  description: string | null;
  photo_paths: string[];
  /** The main link is for any order. It can't be deleted and has no end date. */
  is_main: boolean;
  is_on: boolean;
  /** The last day customers can use it. Null: no end. */
  ends_on: string | null;
  /** Items with prices customers pick from (migration 0014). */
  items: LinkItem[];
  /** What customers pay up front to book, and the extra for Sooner, on this link (migration 0015). Null: none. */
  deposit_minor: number | null;
  rush_fee_minor: number | null;
  created_at: string;
  updated_at: string;
}

/** What the business can change on a link. */
export type OrderLinkChanges = Pick<OrderLinkModel, "title" | "description" | "ends_on" | "photo_paths" | "items" | "deposit_minor" | "rush_fee_minor">;

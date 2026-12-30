import type { FieldErrors, OrderRequestFields } from "../../supabase/functions/_shared/order-link-rules";

/** What the order link shows a customer. Only public details: never orders or requests. */
export interface OrderLinkInfoModel {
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

export type { FieldErrors };

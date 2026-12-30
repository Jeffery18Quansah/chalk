// The text a customer gets when their order is ready. Pure functions, no imports:
// used by the ready-text Edge Function and tested by vitest (src/lib/ready-text-rules.test.ts).

/**
 * A phone number as typed in an order, in the international form SMS needs (+233241234567),
 * or null when it can't be one. Ghana numbers can be typed the local way (024 123 4567).
 */
export function toInternationalPhone(typed: string | null | undefined): string | null {
  const cleaned = (typed ?? "").replace(/[\s\-().]/g, "");
  if (/^0\d{9}$/.test(cleaned)) return `+233${cleaned.slice(1)}`;
  if (/^233\d{9}$/.test(cleaned)) return `+${cleaned}`;
  if (/^\+233\d{9}$/.test(cleaned)) return cleaned;
  // Another country's number, written with its + code.
  if (/^\+[1-9]\d{7,14}$/.test(cleaned)) return cleaned;
  return null;
}

function shorten(text: string, max: number): string {
  const trimmed = text.trim().replace(/\s+/g, " ");
  return trimmed.length <= max ? trimmed : `${trimmed.slice(0, max - 1).trimEnd()}…`;
}

export interface ReadyMessageInput {
  customerName: string;
  item: string | null;
  /** The business's word for an order, e.g. "Clothes order", used when the order has no item. */
  itemWord: string;
  businessName: string | null;
}

/** One short SMS (under 160 letters): who it's from, what's ready. */
export function readyMessage({ customerName, item, itemWord, businessName }: ReadyMessageInput): string {
  const firstName = shorten(customerName.split(" ")[0] ?? "", 20);
  const what = shorten(item || itemWord.toLowerCase(), 40);
  const from = businessName ? ` from ${shorten(businessName, 40)}` : "";
  const greeting = firstName ? `Hi ${firstName}, good news: ` : "Good news: ";
  return `${greeting}your ${what}${from} is ready.`;
}

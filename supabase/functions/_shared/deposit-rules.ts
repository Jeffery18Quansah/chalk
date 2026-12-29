// Small rules for deposit payments, shared by the Edge Functions and tested in src/lib/deposit-rules.test.ts.
// No imports, so Deno and Vitest both load it as it is.

const uuid = "[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}";
const referencePattern = new RegExp(`^chalk_(${uuid})_[a-z0-9]{6}$`, "i");

/**
 * A Paystack reference for one payment attempt on a request: chalk_<request id>_<6 random letters>.
 * Each attempt needs its own reference, and the request id inside lets the webhook find the request
 * even for an older attempt the customer finished in another tab.
 */
export function depositReference(requestId: string, random: () => number = Math.random): string {
  const letters = "abcdefghijklmnopqrstuvwxyz0123456789";
  let suffix = "";
  for (let i = 0; i < 6; i++) suffix += letters[Math.floor(random() * letters.length)];
  return `chalk_${requestId}_${suffix}`;
}

/** The request id inside a reference, or null if it isn't one of Chalk's deposit references. */
export function requestIdFromReference(reference: string): string | null {
  return referencePattern.exec(reference)?.[1]?.toLowerCase() ?? null;
}

/**
 * Paystack needs an email for every payment, but customers aren't asked for one.
 * example.com is reserved and never receives mail, so no receipt reaches a stranger.
 */
export function placeholderEmail(requestId: string): string {
  return `order-${requestId.slice(0, 8)}@example.com`;
}

/** The return address after paying: the same order page, which then checks the payment. */
export function returnAddress(origin: string, token: string): string | null {
  try {
    const url = new URL(origin);
    const local = url.hostname === "localhost" || url.hostname === "127.0.0.1";
    if (url.protocol !== "https:" && !(local && url.protocol === "http:")) return null;
    return `${url.origin}/o/${token}`;
  } catch {
    return null;
  }
}

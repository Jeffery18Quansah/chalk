const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";

/**
 * A new order-link token: 22 random letters and digits (about 130 bits), so links can't be guessed.
 * The order-link Edge Function only accepts tokens of this shape.
 */
export function makeLinkToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(22));
  // 62 letters don't divide 256 evenly, so values past 247 are thrown away to keep every letter equally likely.
  let token = "";
  for (const byte of bytes) if (byte < 248) token += letters[byte % 62];
  return token.length === 22 ? token : token + makeLinkToken().slice(0, 22 - token.length);
}

/** The address customers open, on whatever site Chalk is running from. */
export function orderLinkUrl(token: string, origin = window.location.origin): string {
  return `${origin}/o/${token}`;
}

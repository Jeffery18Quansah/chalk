const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function cedis(minor: number): string {
  const whole = Math.floor(minor / 100).toLocaleString("en-GB");
  const pesewas = minor % 100;
  return pesewas === 0 ? whole : `${whole}.${String(pesewas).padStart(2, "0")}`;
}

/** 35000 → "GH₵ 350", 1250 → "GH₵ 12.50". */
export function formatMoney(minor: number): string {
  return `GH₵ ${cedis(minor)}`;
}

/** "GH₵ 200 of 350", as in the preview. Null when neither is known. */
export function paidText(paidMinor: number | null, priceMinor: number | null): string | null {
  if (priceMinor === null) return paidMinor === null ? null : `${formatMoney(paidMinor)} paid`;
  if (!paidMinor) return `Nothing paid of ${formatMoney(priceMinor)}`;
  if (paidMinor >= priceMinor) return `Paid ${formatMoney(priceMinor)}`;
  return `${formatMoney(paidMinor)} of ${cedis(priceMinor)}`;
}

/** "2026-12-26" → "Sat 26 Dec". */
export function longDate(date: string): string {
  const utc = new Date(`${date}T00:00:00Z`);
  return `${weekdayNames[utc.getUTCDay()]} ${utc.getUTCDate()} ${monthNames[utc.getUTCMonth()]}`;
}

/** The date part of a timestamp, in the business's time zone, as "Sat 26 Dec". */
export function longDateOf(timestamp: string, timezone: string): string {
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(
    new Date(timestamp),
  );
  return longDate(date);
}

/**
 * The number WhatsApp needs: digits only, with the country code.
 * A local Ghana number (024…) gets 233 in front. Null if it's too short to be a number.
 */
export function whatsappNumber(phone: string): string | null {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  else if (digits.startsWith("0")) digits = `233${digits.slice(1)}`;
  return digits.length >= 8 ? digits : null;
}

/** A count that always fits a small space: 1,000 or more shows as "999+". */
export function shortCount(count: number): string {
  return count > 999 ? "999+" : String(count);
}

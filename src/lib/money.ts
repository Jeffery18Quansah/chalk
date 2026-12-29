/**
 * Turns what was typed ("12.50", "GH₵ 1,200") into whole pesewas (1250, 120000).
 * Returns null for an empty box and undefined for something that isn't an amount.
 * Works on the text, not with floating point, so 19.99 is exactly 1999.
 */
export function parseMoneyToMinor(text: string): number | null | undefined {
  const cleaned = text.replace(/GH|₵|,|\s/gi, "");
  if (cleaned === "") return null;

  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) return undefined;

  const cedis = Number(match[1]);
  const pesewas = Number((match[2] ?? "").padEnd(2, "0"));
  return cedis * 100 + pesewas;
}

/** Pesewas back to text for an input box: 5000 → "50", 1250 → "12.5", null → "". */
export function minorToInputText(minor: number | null): string {
  return minor === null ? "" : String(minor / 100);
}

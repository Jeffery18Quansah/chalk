import { z } from "zod";

import { parseMoneyToMinor } from "@/lib/money";

/** Most items one link can list. The database allows no more (migration 0014). */
export const MAX_LINK_ITEMS = 30;

const price = z.string().transform((text, ctx) => {
  const minor = parseMoneyToMinor(text);
  if (minor === null || minor === undefined) {
    ctx.addIssue({ code: "custom", message: "Enter a price like 50 or 12.50" });
    return z.NEVER;
  }
  return minor;
});

// An amount in cedis, saved as pesewas. Empty means none.
const optionalMoney = z.string().transform((text, ctx) => {
  const minor = parseMoneyToMinor(text);
  if (minor === undefined) {
    ctx.addIssue({ code: "custom", message: "Enter an amount like 50 or 12.50" });
    return z.NEVER;
  }
  return minor;
});

const linkItem = z.object({
  id: z.string(),
  name: z.string().trim().min(1, "Enter the item").max(40, "At most 40 letters"),
  price,
});

/**
 * The add/edit link form. `today` is the business's date, so a last day can't be in the past.
 * The main link keeps its name and has no last day.
 */
export const orderLinkFormSchema = (today: string, isMain: boolean) =>
  z.object({
    title: isMain ? z.string() : z.string().trim().min(1, "Give the link a name").max(60, "At most 60 letters"),
    description: z
      .string()
      .trim()
      .max(300, "At most 300 letters")
      .transform((text) => (text === "" ? null : text)),
    endsOn: isMain
      ? z.string().transform(() => null)
      : z
          .string()
          .transform((text) => (text === "" ? null : text))
          .refine((date) => date === null || /^\d{4}-\d{2}-\d{2}$/.test(date), "Pick a day")
          .refine((date) => date === null || date >= today, "Pick today or later"),
    items: z.array(linkItem).max(MAX_LINK_ITEMS, `At most ${MAX_LINK_ITEMS} items`),
    deposit: optionalMoney,
    rushFee: optionalMoney,
  });

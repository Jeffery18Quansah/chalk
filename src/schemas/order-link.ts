import { z } from "zod";

/**
 * The add/edit link form. `today` is the business's date, so a last day can't be in the past.
 * The main link keeps its name and has no last day.
 */
export const orderLinkFormSchema = (today: string, isMain: boolean) =>
  z.object({
    title: isMain ? z.string() : z.string().trim().min(1, "Give the link a name, like “December promo”").max(60, "At most 60 letters"),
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
          .refine((date) => date === null || date >= today, "Pick today or a later day"),
  });

import { z } from "zod";

import { parseMoneyToMinor } from "@/lib/money";

const optionalText = z
  .string()
  .trim()
  .transform((text) => (text === "" ? null : text));

const money = z.string().transform((text, ctx) => {
  const minor = parseMoneyToMinor(text);
  if (minor === undefined) {
    ctx.addIssue({ code: "custom", message: "Enter an amount like 250 or 12.50" });
    return z.NEVER;
  }
  return minor;
});

/** The Add order form. Text fields are kept as typed; this turns them into what the database stores. */
export const addOrderFormSchema = z
  .object({
    customerName: z.string().trim().min(1, "Enter the customer's name"),
    speed: z.enum(["standard", "rush"]),
    dueOn: z.string({ message: "Pick a ready-by date" }).regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a ready-by date"),
    source: z.enum(["snapchat", "whatsapp", "instagram", "tiktok", "call", "in_person", "link", "other"]),
    item: optionalText,
    details: optionalText,
    phone: optionalText,
    notes: optionalText,
    price: money,
    paid: money,
  })
  .refine((form) => form.price === null || form.paid === null || form.paid <= form.price, {
    message: "Paid can't be more than the price",
    path: ["paid"],
  });

export type AddOrderFormInput = z.input<typeof addOrderFormSchema>;
export type AddOrderForm = z.output<typeof addOrderFormSchema>;

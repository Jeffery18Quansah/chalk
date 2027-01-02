import { z } from "zod";

const hour = z.number().int().min(0).max(23);

export const settingsFormSchema = z.object({
  businessName: z
    .string()
    .trim()
    .max(60, "At most 60 letters")
    .transform((text) => (text === "" ? null : text)),
  itemWord: z.string().trim().min(1, "Enter a name, like “Order”").max(40, "At most 40 letters"),
  detailsLabel: z.string().trim().min(1, "Enter a label, like “Details”").max(60, "At most 60 letters"),
  usualDays: z.number({ message: "Enter a number of days" }).int("Enter whole days").min(1, "At least 1 day").max(365, "At most 365 days"),
  // Empty means no limit.
  maxPerDay: z
    .string()
    .trim()
    .transform((text) => (text === "" ? null : Number(text)))
    .pipe(z.number({ message: "Enter a number" }).int("Enter a whole number").min(1, "At least 1").max(999, "At most 999").nullable()),
  workingDays: z.array(z.number().int().min(0).max(6)).min(1, "Choose at least one working day"),
  morningHour: hour,
  eveningHour: hour,
  eveningNudge: z.boolean(),
  timezone: z.string().min(1),
});

export type SettingsFormInput = z.input<typeof settingsFormSchema>;

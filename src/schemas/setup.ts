import { z } from "zod";

export const setupFormSchema = z.object({
  tradeId: z.enum(["clothes", "cakes", "food", "shoes", "furniture", "other"], { message: "Choose what you make" }),
  usualDays: z
    .number({ message: "Enter a number of days" })
    .int("Enter whole days")
    .min(1, "At least 1 day")
    .max(365, "At most 365 days"),
});

export type SetupForm = z.infer<typeof setupFormSchema>;

import type { OrderSource } from "@/models/order";

/** Where an order came from, in the order the chips show. "link" is added by the order link, not picked. */
export const sources: { value: OrderSource; label: string }[] = [
  { value: "snapchat", label: "Snapchat" },
  { value: "whatsapp", label: "WhatsApp" },
  { value: "instagram", label: "Instagram" },
  { value: "tiktok", label: "TikTok" },
  { value: "call", label: "Call" },
  { value: "in_person", label: "In person" },
  { value: "other", label: "Other" },
];

export function sourceLabel(source: OrderSource): string {
  if (source === "link") return "Order link";
  return sources.find((item) => item.value === source)?.label ?? "Other";
}

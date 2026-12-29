import type { Weekday } from "@/models/profile";

export const everyDay: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

export interface Trade {
  id: "clothes" | "cakes" | "shoes" | "furniture" | "other";
  label: string;
  itemWord: string;
  detailsLabel: string;
  usualDays: number;
  /** The three quick choices under "How long does an order usually take?". Includes usualDays. */
  dayChoices: number[];
  workingDays: Weekday[];
}

export type TradeId = Trade["id"];

/**
 * The starting values each trade gives a new profile. All of them can be changed in Settings.
 * Adding a trade means adding one row here, never a new screen.
 */
export const trades: Trade[] = [
  { id: "clothes", label: "Clothes", itemWord: "Clothes order", detailsLabel: "Size and measurements", usualDays: 5, dayChoices: [3, 5, 7], workingDays: everyDay },
  { id: "cakes", label: "Cakes", itemWord: "Cake order", detailsLabel: "Size, flavour and message", usualDays: 3, dayChoices: [2, 3, 5], workingDays: everyDay },
  { id: "shoes", label: "Shoes", itemWord: "Shoe order", detailsLabel: "Size and colour", usualDays: 5, dayChoices: [3, 5, 7], workingDays: everyDay },
  { id: "furniture", label: "Furniture", itemWord: "Furniture order", detailsLabel: "Measurements and material", usualDays: 14, dayChoices: [7, 14, 21], workingDays: everyDay },
  { id: "other", label: "Something else", itemWord: "Order", detailsLabel: "Details", usualDays: 5, dayChoices: [3, 5, 7], workingDays: everyDay },
];

export function findTrade(id: TradeId): Trade {
  return trades.find((trade) => trade.id === id) ?? trades[trades.length - 1];
}

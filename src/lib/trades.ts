import type { Weekday } from "@/models/profile";
import type { ThemeId } from "@/lib/theme";

export const everyDay: Weekday[] = [0, 1, 2, 3, 4, 5, 6];

export interface Trade {
  id: "clothes" | "cakes" | "food" | "shoes" | "furniture" | "other";
  label: string;
  itemWord: string;
  detailsLabel: string;
  usualDays: number;
  /** The three quick choices under "How long does an order usually take?". Includes usualDays. */
  dayChoices: number[];
  workingDays: Weekday[];
  /** The heading over a link's items, e.g. "Menu". */
  itemsLabel: string;
  /** Examples shown in empty fields on the link form. */
  examples: { linkName: string; message: string; item: string };
  /** Three colours that suit the trade, shown first in Settings. Setup starts with the first. */
  themes: [ThemeId, ThemeId, ThemeId];
}

export type TradeId = Trade["id"];

/**
 * The starting values and examples for each trade. The words can all be changed in Settings.
 * Adding a trade means adding one row here, never a new screen.
 */
export const trades: Trade[] = [
  {
    id: "clothes",
    label: "Clothes",
    itemWord: "Clothes order",
    detailsLabel: "Size and measurements",
    usualDays: 5,
    dayChoices: [3, 5, 7],
    workingDays: everyDay,
    itemsLabel: "Styles and prices",
    examples: { linkName: "e.g. Kente tops", message: "e.g. Sizes S to XL.", item: "Style, e.g. Kaba and slit" },
    themes: ["plum", "indigo", "jade"],
  },
  {
    id: "cakes",
    label: "Cakes",
    itemWord: "Cake order",
    detailsLabel: "Size, flavour and message",
    usualDays: 3,
    dayChoices: [2, 3, 5],
    workingDays: everyDay,
    itemsLabel: "Cakes and prices",
    examples: { linkName: "e.g. Birthday cakes", message: "e.g. Tell us the name to write on the cake.", item: "Cake, e.g. Chocolate, 8 inch" },
    themes: ["berry", "cocoa", "pistachio"],
  },
  {
    id: "food",
    label: "Food",
    itemWord: "Food order",
    detailsLabel: "Special requests",
    usualDays: 1,
    dayChoices: [1, 2, 3],
    workingDays: everyDay,
    itemsLabel: "Menu",
    examples: { linkName: "e.g. Friday lunch", message: "e.g. Order by 10am for lunch the same day.", item: "Dish, e.g. Jollof and chicken" },
    themes: ["pepper", "rust", "leaf"],
  },
  {
    id: "shoes",
    label: "Shoes",
    itemWord: "Shoe order",
    detailsLabel: "Size and colour",
    usualDays: 5,
    dayChoices: [3, 5, 7],
    workingDays: everyDay,
    itemsLabel: "Styles and prices",
    examples: { linkName: "e.g. Leather slippers", message: "e.g. Sizes 38 to 46.", item: "Style, e.g. Men's sandals" },
    themes: ["charcoal", "indigo", "rust"],
  },
  {
    id: "furniture",
    label: "Furniture",
    itemWord: "Furniture order",
    detailsLabel: "Measurements and material",
    usualDays: 14,
    dayChoices: [7, 14, 21],
    workingDays: everyDay,
    itemsLabel: "Pieces and prices",
    examples: { linkName: "e.g. Dining sets", message: "e.g. We deliver in Accra.", item: "Piece, e.g. 6-seater table" },
    themes: ["walnut", "lagoon", "jade"],
  },
  {
    id: "other",
    label: "Something else",
    itemWord: "Order",
    detailsLabel: "Details",
    usualDays: 5,
    dayChoices: [3, 5, 7],
    workingDays: everyDay,
    itemsLabel: "Items and prices",
    examples: { linkName: "e.g. December orders", message: "e.g. Tell us anything we should know.", item: "Item, e.g. Small box" },
    themes: ["plum", "lagoon", "indigo"],
  },
];

export function findTrade(id: TradeId): Trade {
  return trades.find((trade) => trade.id === id) ?? trades[trades.length - 1];
}

interface TradeWords {
  itemWord: string;
  detailsLabel: string;
  usualDays: number;
}

/**
 * Picking a different trade in Settings. A word still equal to the old trade's starting word follows the new trade.
 * A word the business typed themselves stays, so a change of trade never wipes their own wording.
 */
export function switchTradeWords(fromId: TradeId, toId: TradeId, current: TradeWords): TradeWords {
  const from = findTrade(fromId);
  const to = findTrade(toId);

  return {
    itemWord: current.itemWord.trim() === from.itemWord ? to.itemWord : current.itemWord,
    detailsLabel: current.detailsLabel.trim() === from.detailsLabel ? to.detailsLabel : current.detailsLabel,
    usualDays: current.usualDays === from.usualDays ? to.usualDays : current.usualDays,
  };
}

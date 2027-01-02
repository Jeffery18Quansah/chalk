import { describe, expect, it } from "vitest";

import { findTrade, switchTradeWords, trades } from "./trades";
import { themes } from "./theme";

describe("trades", () => {
  it("has one row per trade with a unique id", () => {
    const ids = trades.map((trade) => trade.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("gives every trade a positive number of usual days and at least one working day", () => {
    for (const trade of trades) {
      expect(trade.usualDays).toBeGreaterThan(0);
      expect(trade.workingDays.length).toBeGreaterThan(0);
    }
  });

  it("offers the usual days as one of three quick choices", () => {
    for (const trade of trades) {
      expect(trade.dayChoices).toHaveLength(3);
      expect(trade.dayChoices).toContain(trade.usualDays);
    }
  });

  it("matches the starting values in the brief", () => {
    expect(findTrade("cakes")).toMatchObject({ itemWord: "Cake order", detailsLabel: "Size, flavour and message", usualDays: 3 });
    expect(findTrade("furniture")).toMatchObject({ usualDays: 14 });
  });

  it("suggests three different, existing colours for every trade", () => {
    const themeIds: string[] = themes.map((theme) => theme.id);
    for (const trade of trades) {
      expect(new Set(trade.themes).size).toBe(3);
      for (const id of trade.themes) expect(themeIds).toContain(id);
    }
  });

  it("starts food orders on next-day timings", () => {
    expect(findTrade("food")).toMatchObject({ itemWord: "Food order", usualDays: 1, dayChoices: [1, 2, 3], itemsLabel: "Menu" });
  });

  it("moves starting words to the new trade when switching", () => {
    const words = { itemWord: "Clothes order", detailsLabel: "Size and measurements", usualDays: 5 };
    expect(switchTradeWords("clothes", "food", words)).toEqual({ itemWord: "Food order", detailsLabel: "Special requests", usualDays: 1 });
  });

  it("keeps words the business changed themselves when switching", () => {
    const words = { itemWord: "Kaba order", detailsLabel: "Size and measurements", usualDays: 9 };
    expect(switchTradeWords("clothes", "cakes", words)).toEqual({ itemWord: "Kaba order", detailsLabel: "Size, flavour and message", usualDays: 9 });
  });
});

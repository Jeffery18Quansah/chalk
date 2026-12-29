import { describe, expect, it } from "vitest";

import { findTrade, trades } from "./trades";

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
});

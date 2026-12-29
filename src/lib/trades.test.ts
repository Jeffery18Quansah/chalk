import { describe, expect, it } from "vitest";

import { trades } from "./trades";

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

  it("matches the starting values in the brief", () => {
    const cakes = trades.find((trade) => trade.id === "cakes");
    expect(cakes).toMatchObject({ itemWord: "Cake order", detailsLabel: "Size, flavour and message", usualDays: 3 });
  });
});

import { describe, expect, it } from "vitest";

import { checkOrderRequest, itemsSummary, linkIsOpen, linkStandardDate, orderAmounts, priceOrder } from "../../supabase/functions/_shared/order-link-rules";
import { readyByChoices } from "./due-dates";

import type { Weekday } from "@/models/profile";

const everyDay: Weekday[] = [0, 1, 2, 3, 4, 5, 6];
const closedSundays: Weekday[] = [1, 2, 3, 4, 5, 6];

describe("linkStandardDate", () => {
  const cases: { usualDays: number; workingDays: Weekday[]; counts: Record<string, number>; maxPerDay: number | null }[] = [
    { usualDays: 5, workingDays: everyDay, counts: {}, maxPerDay: null },
    { usualDays: 3, workingDays: closedSundays, counts: {}, maxPerDay: null },
    { usualDays: 5, workingDays: everyDay, counts: { "2027-01-03": 4, "2027-01-04": 4 }, maxPerDay: 4 },
    { usualDays: 3, workingDays: closedSundays, counts: { "2027-01-01": 2, "2027-01-02": 2 }, maxPerDay: 2 },
    { usualDays: 14, workingDays: [1, 2, 3, 4, 5] as Weekday[], counts: { "2027-01-18": 9 }, maxPerDay: 3 },
  ];

  it.each(cases)("matches the app's first standard date ($usualDays days, limit $maxPerDay)", (input) => {
    const today = "2026-12-29";
    const app = readyByChoices({ speed: "standard", today, ...input })[0];
    expect(linkStandardDate({ today, ...input })).toBe(app);
  });
});

describe("checkOrderRequest", () => {
  const dates = { today: "2026-12-29", standardDate: "2027-01-03" };
  const good = {
    requestId: "8f14e45f-ceea-4e7a-9a3b-2b1c4d5e6f70",
    customerName: "  Ama   Boateng ",
    phone: "024 123 4567",
    item: "Ankara dress",
    details: "",
    speed: "standard",
    neededBy: null,
  };

  it("accepts a standard order and gives it the standard date", () => {
    const result = checkOrderRequest(good, dates);
    expect(result).toEqual({
      ok: true,
      value: { ...good, customerName: "Ama Boateng", speed: "standard", neededBy: "2027-01-03" },
    });
  });

  it("accepts a rush order for a date before the standard one", () => {
    const result = checkOrderRequest({ ...good, speed: "rush", neededBy: "2026-12-31" }, dates);
    expect(result.ok && result.value.neededBy).toBe("2026-12-31");
  });

  it("refuses a rush date that isn't sooner, or is in the past", () => {
    const notSooner = checkOrderRequest({ ...good, speed: "rush", neededBy: "2027-01-03" }, dates);
    const past = checkOrderRequest({ ...good, speed: "rush", neededBy: "2026-12-28" }, dates);
    expect(!notSooner.ok && notSooner.errors.neededBy).toMatch(/not sooner/);
    expect(!past.ok && past.errors.neededBy).toMatch(/today or a later/);
  });

  it("needs a name, a real phone number and something to make", () => {
    const result = checkOrderRequest({ ...good, customerName: " ", phone: "12ab", item: "", details: "" }, dates);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["customerName", "item", "phone"]);
  });

  it("accepts details without an item", () => {
    expect(checkOrderRequest({ ...good, item: "", details: "Size 12, red" }, dates).ok).toBe(true);
  });

  it("refuses anything that isn't an object or has a made-up id", () => {
    expect(checkOrderRequest(null, dates).ok).toBe(false);
    const result = checkOrderRequest({ ...good, requestId: "1" }, dates);
    expect(!result.ok && result.errors.requestId).toBeTruthy();
  });

  it("refuses text that is too long", () => {
    const result = checkOrderRequest({ ...good, customerName: "A".repeat(81), details: "x".repeat(1001) }, dates);
    expect(!result.ok && Object.keys(result.errors).sort()).toEqual(["customerName", "details"]);
  });
});

describe("linkIsOpen", () => {
  const today = "2027-01-01";

  it("is open when on with no end date", () => {
    expect(linkIsOpen({ is_on: true, ends_on: null }, today)).toBe(true);
  });

  it("stays open through its last day, then closes", () => {
    expect(linkIsOpen({ is_on: true, ends_on: today }, today)).toBe(true);
    expect(linkIsOpen({ is_on: true, ends_on: "2026-12-31" }, today)).toBe(false);
  });

  it("is closed when turned off", () => {
    expect(linkIsOpen({ is_on: false, ends_on: null }, today)).toBe(false);
  });
});

describe("priceOrder", () => {
  const items = [
    { id: "a", name: "Jollof", price_minor: 3000 },
    { id: "b", name: "Kelewele", price_minor: 1500 },
  ];

  it("prices picks with the link's own prices, in the link's order", () => {
    const priced = priceOrder(items, [
      { id: "b", quantity: 1, price_minor: 1 },
      { id: "a", quantity: 2 },
    ]);
    expect(priced).toEqual({
      ok: true,
      lines: [
        { name: "Jollof", price_minor: 3000, quantity: 2 },
        { name: "Kelewele", price_minor: 1500, quantity: 1 },
      ],
      itemsMinor: 7500,
    });
  });

  it("ignores items that aren't on the link, and zero quantities", () => {
    expect(priceOrder(items, [{ id: "zzz", quantity: 3 }, { id: "a", quantity: 0 }])).toEqual({ ok: false, error: "Pick at least one item" });
    expect(priceOrder(items, "nonsense")).toEqual({ ok: false, error: "Pick at least one item" });
  });

  it.each([-1, 1.5, 21, "2"])("refuses a quantity of %s", (quantity) => {
    expect(priceOrder(items, [{ id: "a", quantity }]).ok).toBe(false);
  });
});

describe("itemsSummary", () => {
  it("names each item, with how many when more than one", () => {
    expect(
      itemsSummary([
        { name: "Jollof", price_minor: 3000, quantity: 2 },
        { name: "Kelewele", price_minor: 1500, quantity: 1 },
      ]),
    ).toBe("2 × Jollof, Kelewele");
  });

  it("fits the 120-letter item field", () => {
    const lines = Array.from({ length: 10 }, (_, i) => ({ name: `Very long item name number ${i}`, price_minor: 100, quantity: 1 }));
    const summary = itemsSummary(lines);
    expect(summary.length).toBeLessThanOrEqual(120);
    expect(summary.endsWith("…")).toBe(true);
  });
});

describe("orderAmounts", () => {
  it("adds the rush fee only for Sooner", () => {
    expect(orderAmounts({ itemsMinor: 7500, speed: "rush", rushFeeMinor: 2000, depositMinor: null })).toEqual({ totalMinor: 9500, payNowMinor: null });
    expect(orderAmounts({ itemsMinor: 7500, speed: "standard", rushFeeMinor: 2000, depositMinor: null })).toEqual({ totalMinor: 7500, payNowMinor: null });
  });

  it("never asks to pay more than the total up front", () => {
    expect(orderAmounts({ itemsMinor: 3000, speed: "standard", rushFeeMinor: null, depositMinor: 5000 }).payNowMinor).toBe(3000);
    expect(orderAmounts({ itemsMinor: 30000, speed: "standard", rushFeeMinor: null, depositMinor: 5000 }).payNowMinor).toBe(5000);
  });

  it("keeps the pay to book amount on links without items", () => {
    expect(orderAmounts({ itemsMinor: null, speed: "rush", rushFeeMinor: 2000, depositMinor: 5000 })).toEqual({ totalMinor: null, payNowMinor: 5000 });
  });
});

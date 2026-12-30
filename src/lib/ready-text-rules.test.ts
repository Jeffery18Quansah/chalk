import { describe, expect, it } from "vitest";

import { readyMessage, toInternationalPhone } from "../../supabase/functions/_shared/ready-text-rules";

describe("toInternationalPhone", () => {
  it.each([
    ["024 123 4567", "+233241234567"],
    ["0241234567", "+233241234567"],
    ["024-123-4567", "+233241234567"],
    ["233241234567", "+233241234567"],
    ["+233 24 123 4567", "+233241234567"],
    ["+44 7700 900123", "+447700900123"],
  ])("reads %s", (typed, expected) => {
    expect(toInternationalPhone(typed)).toBe(expected);
  });

  it.each([null, "", "12345", "024 123 456", "call me", "+0123456789"])("rejects %s", (typed) => {
    expect(toInternationalPhone(typed)).toBeNull();
  });
});

describe("readyMessage", () => {
  it("says who, what and from whom", () => {
    expect(readyMessage({ customerName: "Ama Boateng", item: "Ankara dress", itemWord: "Clothes order", businessName: "Kofi Tailoring" })).toBe(
      "Hi Ama, good news: your Ankara dress from Kofi Tailoring is ready.",
    );
  });

  it("uses the business's word when there's no item, and leaves out a missing business name", () => {
    expect(readyMessage({ customerName: "Yaw", item: null, itemWord: "Cake order", businessName: null })).toBe("Hi Yaw, good news: your cake order is ready.");
  });

  it("stays within one SMS even with long names", () => {
    const long = "x".repeat(200);
    expect(readyMessage({ customerName: long, item: long, itemWord: "Order", businessName: long }).length).toBeLessThanOrEqual(160);
  });
});

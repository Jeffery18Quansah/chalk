import { describe, expect, it } from "vitest";

import { formatMoney, longDate, paidText, shortCount, whatsappNumber } from "./format";

describe("formatMoney", () => {
  it("shows cedis, with pesewas only when there are some", () => {
    expect(formatMoney(35000)).toBe("GH₵ 350");
    expect(formatMoney(1250)).toBe("GH₵ 12.50");
    expect(formatMoney(120000)).toBe("GH₵ 1,200");
  });
});

describe("paidText", () => {
  it("reads like the preview", () => {
    expect(paidText(20000, 35000)).toBe("GH₵ 200 of 350");
    expect(paidText(35000, 35000)).toBe("Paid GH₵ 350");
    expect(paidText(null, 35000)).toBe("Nothing paid of GH₵ 350");
    expect(paidText(5000, null)).toBe("GH₵ 50 paid");
    expect(paidText(null, null)).toBeNull();
  });
});

describe("longDate", () => {
  it("shows weekday, day and month", () => {
    expect(longDate("2026-12-26")).toBe("Sat 26 Dec");
  });
});

describe("whatsappNumber", () => {
  it("turns a Ghana number into the international form WhatsApp needs", () => {
    expect(whatsappNumber("024 123 4567")).toBe("233241234567");
    expect(whatsappNumber("+233 24 123 4567")).toBe("233241234567");
    expect(whatsappNumber("00233241234567")).toBe("233241234567");
    expect(whatsappNumber("+44 7700 900123")).toBe("447700900123");
  });

  it("returns null for something too short to be a number", () => {
    expect(whatsappNumber("12")).toBeNull();
    expect(whatsappNumber("")).toBeNull();
  });
});

describe("shortCount", () => {
  it("shows counts up to 999 in full", () => {
    expect(shortCount(0)).toBe("0");
    expect(shortCount(100)).toBe("100");
    expect(shortCount(999)).toBe("999");
  });

  it("caps bigger counts so they fit a day on the board", () => {
    expect(shortCount(1000)).toBe("999+");
    expect(shortCount(25000)).toBe("999+");
  });
});

import { describe, expect, it } from "vitest";

import { parseMoneyToMinor } from "./money";

describe("parseMoneyToMinor", () => {
  it("turns cedis into whole pesewas", () => {
    expect(parseMoneyToMinor("250")).toBe(25000);
    expect(parseMoneyToMinor("12.5")).toBe(1250);
    expect(parseMoneyToMinor("0.10")).toBe(10);
    expect(parseMoneyToMinor("19.99")).toBe(1999); // no floating point drift
  });

  it("accepts spaces, commas and a cedi sign", () => {
    expect(parseMoneyToMinor(" GH₵ 1,200.00 ")).toBe(120000);
    expect(parseMoneyToMinor("₵45")).toBe(4500);
  });

  it("returns null for an empty box", () => {
    expect(parseMoneyToMinor("")).toBeNull();
    expect(parseMoneyToMinor("   ")).toBeNull();
  });

  it("returns undefined for something that isn't an amount", () => {
    expect(parseMoneyToMinor("abc")).toBeUndefined();
    expect(parseMoneyToMinor("12.345")).toBeUndefined();
    expect(parseMoneyToMinor("-5")).toBeUndefined();
  });
});

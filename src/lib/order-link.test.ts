import { describe, expect, it } from "vitest";

import { makeLinkToken, orderLinkUrl } from "./order-link";

describe("makeLinkToken", () => {
  it("makes 22 letters and digits", () => {
    for (let i = 0; i < 200; i += 1) expect(makeLinkToken()).toMatch(/^[A-Za-z0-9]{22}$/);
  });

  it("makes a different token each time", () => {
    const tokens = new Set(Array.from({ length: 500 }, () => makeLinkToken()));
    expect(tokens.size).toBe(500);
  });
});

describe("orderLinkUrl", () => {
  it("puts the token after /o/", () => {
    expect(orderLinkUrl("abc123", "https://chalk.example")).toBe("https://chalk.example/o/abc123");
  });
});

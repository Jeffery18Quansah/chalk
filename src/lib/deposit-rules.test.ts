import { describe, expect, it } from "vitest";

import { depositReference, placeholderEmail, requestIdFromReference, returnAddress } from "../../supabase/functions/_shared/deposit-rules";

const id = "8f14e45f-ceea-4e7a-9a3b-2b1c4d5e6f70";

describe("depositReference", () => {
  it("carries the request id and a 6-letter suffix", () => {
    expect(depositReference(id)).toMatch(new RegExp(`^chalk_${id}_[a-z0-9]{6}$`));
  });

  it("is different for each attempt", () => {
    expect(depositReference(id)).not.toBe(depositReference(id));
  });
});

describe("requestIdFromReference", () => {
  it("finds the request id again", () => {
    expect(requestIdFromReference(depositReference(id))).toBe(id);
  });

  it("ignores references that aren't Chalk deposits", () => {
    expect(requestIdFromReference("T123456789")).toBeNull();
    expect(requestIdFromReference(`chalk_${id}`)).toBeNull();
    expect(requestIdFromReference(`chalk_not-a-uuid_abcdef`)).toBeNull();
  });
});

describe("placeholderEmail", () => {
  it("uses a reserved domain that never receives mail", () => {
    expect(placeholderEmail(id)).toBe("order-8f14e45f@example.com");
  });
});

describe("returnAddress", () => {
  it("sends the customer back to the same order page", () => {
    expect(returnAddress("https://chalk.example", "AbC123")).toBe("https://chalk.example/o/AbC123");
    expect(returnAddress("http://localhost:5173", "AbC123")).toBe("http://localhost:5173/o/AbC123");
  });

  it("refuses plain http on a real site, and nonsense", () => {
    expect(returnAddress("http://chalk.example", "AbC123")).toBeNull();
    expect(returnAddress("not a url", "AbC123")).toBeNull();
  });
});

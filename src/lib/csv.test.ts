import { describe, expect, it } from "vitest";

import { toCsv } from "./csv";

describe("toCsv", () => {
  it("quotes cells with commas, quotes or new lines", () => {
    expect(toCsv([["Name", "Notes"], ["Ama", 'Size "L", long'], ["Kojo", "line one\nline two"]])).toBe(
      'Name,Notes\r\nAma,"Size ""L"", long"\r\nKojo,"line one\nline two"',
    );
  });

  it("writes empty cells for null", () => {
    expect(toCsv([["a", null, 3]])).toBe("a,,3");
  });

  it("stops spreadsheet apps running a cell as a formula", () => {
    expect(toCsv([["=SUM(A1)", "+233", "-5"]])).toBe("'=SUM(A1),'+233,'-5");
  });
});

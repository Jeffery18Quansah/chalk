import { describe, expect, it } from "vitest";

import { addDays, dayLabel, isFullDay, readyByChoices, standardDueDate, todayIn, weekdayOf } from "./due-dates";

import type { Weekday } from "@/models/profile";

const everyDay: Weekday[] = [0, 1, 2, 3, 4, 5, 6];
const closedSundays: Weekday[] = [1, 2, 3, 4, 5, 6];
const weekdaysOnly: Weekday[] = [1, 2, 3, 4, 5];

describe("todayIn", () => {
  it("uses the business's time zone, not the computer's", () => {
    // 23:30 on 31 Dec in London is already 1 Jan in Tokyo.
    const now = new Date("2026-12-31T23:30:00Z");
    expect(todayIn("Africa/Accra", now)).toBe("2026-12-31");
    expect(todayIn("Asia/Tokyo", now)).toBe("2027-01-01");
  });
});

describe("addDays and weekdayOf", () => {
  it("crosses months and years without shifting a day", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2027-01-02", -3)).toBe("2026-12-30");
  });

  it("knows the weekday (0 = Sunday)", () => {
    expect(weekdayOf("2026-12-29")).toBe(2); // Tuesday
    expect(weekdayOf("2027-01-03")).toBe(0); // Sunday
  });
});

describe("standardDueDate", () => {
  it("runs straight through for a business that works every day", () => {
    // The tailor: 5 days from Tuesday 29 Dec is Sunday 3 Jan.
    expect(standardDueDate("2026-12-29", 5, everyDay)).toBe("2027-01-03");
  });

  it("skips the days a business is closed", () => {
    // A baker closed on Sundays: 3 days from Friday 1 Jan = Sat 2, (Sun 3 skipped), Mon 4, Tue 5.
    expect(standardDueDate("2027-01-01", 3, closedSundays)).toBe("2027-01-05");
  });

  it("never lands on a closed day", () => {
    // Weekdays only: 1 day from Friday is Monday.
    expect(standardDueDate("2027-01-01", 1, weekdaysOnly)).toBe("2027-01-04");
  });

  it("treats an empty working-days list as every day rather than looping forever", () => {
    expect(standardDueDate("2026-12-29", 2, [])).toBe("2026-12-31");
  });
});

describe("readyByChoices", () => {
  it("offers the standard date first, then the next two working days", () => {
    expect(readyByChoices({ speed: "standard", today: "2026-12-29", usualDays: 5, workingDays: everyDay })).toEqual([
      "2027-01-03",
      "2027-01-04",
      "2027-01-05",
    ]);
  });

  it("offers today and the next two working days for rush", () => {
    expect(readyByChoices({ speed: "rush", today: "2026-12-29", usualDays: 5, workingDays: everyDay })).toEqual([
      "2026-12-29",
      "2026-12-30",
      "2026-12-31",
    ]);
  });

  it("skips days that are already full for a standard order", () => {
    const counts = { "2027-01-03": 5, "2027-01-04": 2, "2027-01-05": 5 };
    expect(readyByChoices({ speed: "standard", today: "2026-12-29", usualDays: 5, workingDays: everyDay, counts, maxPerDay: 5 })).toEqual([
      "2027-01-04",
      "2027-01-06",
      "2027-01-07",
    ]);
  });

  it("skips full days and closed days together", () => {
    // Fri 1 Jan is the standard date. Fri and Sat are full, and Sun 3 Jan is closed, so Monday comes first.
    const counts = { "2027-01-01": 3, "2027-01-02": 3 };
    expect(readyByChoices({ speed: "standard", today: "2026-12-29", usualDays: 3, workingDays: closedSundays, counts, maxPerDay: 3 })).toEqual([
      "2027-01-04",
      "2027-01-05",
      "2027-01-06",
    ]);
  });

  it("keeps full days for rush, so a rush order can be squeezed in", () => {
    const counts = { "2026-12-29": 9 };
    expect(readyByChoices({ speed: "rush", today: "2026-12-29", usualDays: 5, workingDays: everyDay, counts, maxPerDay: 5 })[0]).toBe("2026-12-29");
  });

  it("skips nothing when there is no limit or the counts aren't loaded", () => {
    const counts = { "2027-01-03": 50 };
    expect(readyByChoices({ speed: "standard", today: "2026-12-29", usualDays: 5, workingDays: everyDay, counts, maxPerDay: null })[0]).toBe("2027-01-03");
    expect(readyByChoices({ speed: "standard", today: "2026-12-29", usualDays: 5, workingDays: everyDay, maxPerDay: 5 })[0]).toBe("2027-01-03");
  });

  it("starts rush on the next open day when today is a closed day", () => {
    // Sunday 3 Jan, closed Sundays.
    expect(readyByChoices({ speed: "rush", today: "2027-01-03", usualDays: 3, workingDays: closedSundays })).toEqual([
      "2027-01-04",
      "2027-01-05",
      "2027-01-06",
    ]);
  });
});

describe("dayLabel", () => {
  it("says Today for today and a short day and date otherwise", () => {
    expect(dayLabel("2026-12-29", "2026-12-29")).toBe("Today");
    expect(dayLabel("2026-12-30", "2026-12-29")).toBe("Wed 30");
    expect(dayLabel("2027-01-03", "2026-12-29")).toBe("Sun 3");
  });
});

describe("isFullDay", () => {
  it("is full once the count reaches the limit", () => {
    expect(isFullDay("2027-01-04", { "2027-01-04": 4 }, 5)).toBe(false);
    expect(isFullDay("2027-01-04", { "2027-01-04": 5 }, 5)).toBe(true);
    expect(isFullDay("2027-01-04", { "2027-01-04": 7 }, 5)).toBe(true);
  });

  it("is never full without a limit", () => {
    expect(isFullDay("2027-01-04", { "2027-01-04": 99 }, null)).toBe(false);
  });
});

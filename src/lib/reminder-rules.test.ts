import { describe, expect, it } from "vitest";

import {
  addedOn,
  eveningMessage,
  localDateAndHour,
  morningMessage,
  reminderForHour,
} from "../../supabase/functions/_shared/reminder-rules";

const profile = { morning_hour: 7, evening_hour: 20, evening_nudge: true, timezone: "Africa/Accra" };
const today = "2026-12-30";

describe("localDateAndHour", () => {
  it("reads the hour where the business is", () => {
    const now = new Date("2026-12-30T07:15:00Z");
    expect(localDateAndHour("Africa/Accra", now)).toEqual({ date: "2026-12-30", hour: 7 });
    expect(localDateAndHour("Africa/Lagos", now)).toEqual({ date: "2026-12-30", hour: 8 });
  });

  it("moves the date past midnight", () => {
    expect(localDateAndHour("Africa/Nairobi", new Date("2026-12-30T22:30:00Z"))).toEqual({ date: "2026-12-31", hour: 1 });
  });

  it("falls back to Ghana for a bad time zone", () => {
    expect(localDateAndHour("Not/AZone", new Date("2026-12-30T07:15:00Z"))).toEqual({ date: "2026-12-30", hour: 7 });
  });
});

describe("reminderForHour", () => {
  it("picks the morning and evening hours only", () => {
    expect(reminderForHour(7, profile)).toBe("morning");
    expect(reminderForHour(20, profile)).toBe("evening");
    expect(reminderForHour(12, profile)).toBeNull();
  });

  it("skips the evening when the nudge is off", () => {
    expect(reminderForHour(20, { ...profile, evening_nudge: false })).toBeNull();
  });

  it("sends the morning one when both hours are the same", () => {
    expect(reminderForHour(9, { ...profile, morning_hour: 9, evening_hour: 9 })).toBe("morning");
  });
});

describe("morningMessage", () => {
  it("counts today and late, with names", () => {
    const message = morningMessage(
      [
        { customer_name: "Ama", due_on: "2026-12-28" },
        { customer_name: "Kofi", due_on: today },
        { customer_name: "Esi", due_on: today },
        { customer_name: "Yaw", due_on: "2026-12-31" },
        { customer_name: "Later", due_on: "2027-01-05" },
      ],
      today,
    );
    expect(message).toEqual({
      title: "2 due today, 1 late",
      body: "Late: Ama. Today: Kofi and Esi. Tomorrow: Yaw.",
    });
  });

  it("uses tomorrow as the title when nothing else is due", () => {
    expect(morningMessage([{ customer_name: "Yaw", due_on: "2026-12-31" }], today)).toEqual({
      title: "1 due tomorrow",
      body: "Tomorrow: Yaw.",
    });
  });

  it("shortens long name lists", () => {
    const orders = ["A", "B", "C", "D", "E"].map((name) => ({ customer_name: name, due_on: today }));
    expect(morningMessage(orders, today)?.body).toBe("Today: A, B, C and 2 more.");
  });

  it("is skipped when nothing is late, due today or tomorrow", () => {
    expect(morningMessage([], today)).toBeNull();
    expect(morningMessage([{ customer_name: "Later", due_on: "2027-01-05" }], today)).toBeNull();
  });
});

describe("evening nudge", () => {
  it("only asks when nothing was added that day", () => {
    expect(eveningMessage(false)?.title).toBe("Any orders today?");
    expect(eveningMessage(true)).toBeNull();
  });

  it("counts an order as added today in the business's time zone", () => {
    expect(addedOn(today, ["2026-12-30T09:00:00Z"], "Africa/Accra")).toBe(true);
    expect(addedOn(today, ["2026-12-29T23:30:00Z"], "Africa/Accra")).toBe(false);
    // 23:30 UTC on the 29th is already the 30th in Nairobi.
    expect(addedOn(today, ["2026-12-29T23:30:00Z"], "Africa/Nairobi")).toBe(true);
  });
});

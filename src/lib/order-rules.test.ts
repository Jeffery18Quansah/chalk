import { describe, expect, it } from "vitest";

import { daysBetween, daysLeftText, daysStrip, dueNote, groupForToday, headline, isLate, weekBoard } from "./order-rules";

import type { OrderModel } from "@/models/order";

const today = "2026-12-29"; // Tuesday

function order(overrides: Partial<OrderModel>): OrderModel {
  return {
    id: crypto.randomUUID(),
    owner_id: "u",
    customer_name: "Ama",
    item: null,
    speed: "standard",
    status: "to_do",
    source: "other",
    ordered_on: "2026-12-24",
    due_on: today,
    photo_paths: [],
    phone: null,
    details: null,
    notes: null,
    price_minor: null,
    paid_minor: null,
    ready_at: null,
    delivered_at: null,
    ready_text_at: null,
    ready_text_status: null,
    created_at: "2026-12-24T10:00:00Z",
    updated_at: "2026-12-24T10:00:00Z",
    ...overrides,
  };
}

describe("daysBetween", () => {
  it("counts calendar days between two dates", () => {
    expect(daysBetween("2026-12-29", "2027-01-03")).toBe(5);
    expect(daysBetween("2026-12-29", "2026-12-27")).toBe(-2);
  });
});

describe("isLate", () => {
  it("is late only when due before today and still to do", () => {
    expect(isLate(order({ due_on: "2026-12-28" }), today)).toBe(true);
    expect(isLate(order({ due_on: today }), today)).toBe(false);
    expect(isLate(order({ due_on: "2026-12-28", status: "ready" }), today)).toBe(false);
  });
});

describe("daysLeftText", () => {
  it("writes the days out", () => {
    expect(daysLeftText("2027-01-01", today)).toBe("3 days left");
    expect(daysLeftText("2026-12-30", today)).toBe("Due tomorrow");
    expect(daysLeftText(today, today)).toBe("Due today");
    expect(daysLeftText("2026-12-28", today)).toBe("1 day late");
    expect(daysLeftText("2026-12-25", today)).toBe("4 days late");
  });
});

describe("groupForToday", () => {
  it("puts orders in late, today, tomorrow and ready, rush first in each", () => {
    const lateOld = order({ customer_name: "Kojo", due_on: "2026-12-26" });
    const lateNew = order({ customer_name: "Esi", due_on: "2026-12-28" });
    const todayStandard = order({ customer_name: "Daniel", created_at: "2026-12-20T00:00:00Z" });
    const todayRush = order({ customer_name: "Ama", speed: "rush", created_at: "2026-12-28T00:00:00Z" });
    const tomorrow = order({ customer_name: "Yaw", due_on: "2026-12-30" });
    const later = order({ customer_name: "Nana", due_on: "2027-01-02" });
    const ready = order({ customer_name: "Efua", status: "ready", due_on: "2026-12-27" });
    const delivered = order({ status: "delivered" });

    const groups = groupForToday([todayStandard, later, tomorrow, lateNew, ready, todayRush, lateOld, delivered], today);

    expect(groups.late.map((o) => o.customer_name)).toEqual(["Kojo", "Esi"]);
    expect(groups.today.map((o) => o.customer_name)).toEqual(["Ama", "Daniel"]);
    expect(groups.tomorrow.map((o) => o.customer_name)).toEqual(["Yaw"]);
    expect(groups.ready.map((o) => o.customer_name)).toEqual(["Efua"]);
  });
});

describe("headline", () => {
  it("counts orders without naming the trade", () => {
    expect(headline({ late: 1, today: 2, tomorrow: 0 })).toEqual({ title: "2 due today", line: "1 is late. Start with that one." });
    expect(headline({ late: 2, today: 1, tomorrow: 0 })).toEqual({ title: "1 due today", line: "2 are late. Start with those." });
    expect(headline({ late: 0, today: 3, tomorrow: 2 })).toEqual({ title: "3 due today", line: "2 due tomorrow." });
    expect(headline({ late: 2, today: 0, tomorrow: 0 })).toEqual({ title: "2 late", line: "Nothing else due today." });
    expect(headline({ late: 0, today: 0, tomorrow: 1 })).toEqual({ title: "Nothing due today", line: "1 due tomorrow." });
    expect(headline({ late: 0, today: 0, tomorrow: 0 })).toEqual({ title: "Nothing due today", line: "Add an order when it comes in." });
  });
});

describe("weekBoard", () => {
  it("counts unfinished orders for the next seven days, rush counted separately", () => {
    const days = weekBoard(
      [
        order({ due_on: today, speed: "rush" }),
        order({ due_on: today }),
        order({ due_on: "2026-12-31" }),
        order({ due_on: "2026-12-28" }), // late: not on the board
        order({ due_on: "2026-12-30", status: "ready" }), // ready: not on the board
        order({ due_on: "2027-01-05" }), // 8th day: not on the board
      ],
      today,
    );

    expect(days.map((d) => d.label)).toEqual(["Today", "Wed", "Thu", "Fri", "Sat", "Sun", "Mon"]);
    expect(days[0]).toMatchObject({ date: today, count: 2, rush: 1 });
    expect(days[2]).toMatchObject({ date: "2026-12-31", count: 1, rush: 0 });
    expect(days[1].count).toBe(0);
  });
});

describe("daysStrip", () => {
  it("has one block per day, filled as days pass", () => {
    expect(daysStrip("2026-12-26", "2026-12-31", today)).toEqual({ blocks: 5, filled: 3, late: false, continuous: false });
  });

  it("fills everything when late", () => {
    expect(daysStrip("2026-12-20", "2026-12-27", today)).toEqual({ blocks: 7, filled: 7, late: true, continuous: false });
  });

  it("draws one continuous bar for more than 10 days", () => {
    expect(daysStrip("2026-12-19", "2027-01-08", today)).toEqual({ blocks: 20, filled: 10, late: false, continuous: true });
  });

  it("shows one block for a same-day order", () => {
    expect(daysStrip(today, today, today)).toEqual({ blocks: 1, filled: 0, late: false, continuous: false });
  });
});

describe("dueNote", () => {
  it("says late only for orders still to do", () => {
    expect(dueNote(order({ due_on: "2026-12-27" }), today)).toBe("2 days late");
    expect(dueNote(order({ due_on: "2026-12-27", status: "ready" }), today)).toBe("Was due Sun 27 Dec");
  });

  it("names today, tomorrow, or the date", () => {
    expect(dueNote(order({ due_on: today }), today)).toBe("Due today");
    expect(dueNote(order({ due_on: "2026-12-30" }), today)).toBe("Due tomorrow");
    expect(dueNote(order({ due_on: "2027-01-02" }), today)).toBe("Due Sat 2 Jan");
  });
});

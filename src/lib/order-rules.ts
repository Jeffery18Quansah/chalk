import type { OrderModel } from "@/models/order";

import { addDays, dayLabel } from "./due-dates";
import { longDate } from "./format";

// The rules for where an order shows and what it says. "Late" is always worked out here,
// never saved: due before today (in the business's time zone) and still to do.

const msPerDay = 86_400_000;

/** Calendar days from `from` to `to` (negative if `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / msPerDay);
}

export function isLate(order: OrderModel, today: string): boolean {
  return order.status === "to_do" && order.due_on < today;
}

export function daysLeftText(dueOn: string, today: string): string {
  const days = daysBetween(today, dueOn);
  if (days === 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  if (days > 1) return `${days} days left`;
  return days === -1 ? "1 day late" : `${-days} days late`;
}

/** Rush first, then the earliest due, then the oldest order. */
export function byUrgency(a: OrderModel, b: OrderModel): number {
  if (a.speed !== b.speed) return a.speed === "rush" ? -1 : 1;
  if (a.due_on !== b.due_on) return a.due_on < b.due_on ? -1 : 1;
  return a.created_at < b.created_at ? -1 : 1;
}

export interface TodayGroups {
  late: OrderModel[];
  today: OrderModel[];
  tomorrow: OrderModel[];
  ready: OrderModel[];
}

export function groupForToday(orders: OrderModel[], today: string): TodayGroups {
  const tomorrow = addDays(today, 1);
  const toDo = orders.filter((order) => order.status === "to_do");

  return {
    // Oldest late first: those customers have waited longest.
    late: toDo.filter((order) => order.due_on < today).sort((a, b) => (a.due_on === b.due_on ? byUrgency(a, b) : a.due_on < b.due_on ? -1 : 1)),
    today: toDo.filter((order) => order.due_on === today).sort(byUrgency),
    tomorrow: toDo.filter((order) => order.due_on === tomorrow).sort(byUrgency),
    ready: orders.filter((order) => order.status === "ready").sort(byUrgency),
  };
}

interface Counts {
  late: number;
  today: number;
  tomorrow: number;
}

/** Today's big headline and the line under it. Counts orders, never names the trade. */
export function headline({ late, today, tomorrow }: Counts): { title: string; line: string } {
  const tomorrowLine = `${tomorrow} due tomorrow.`;

  if (today > 0) {
    if (late === 1) return { title: `${today} due today`, line: "1 is late. Start with that one." };
    if (late > 1) return { title: `${today} due today`, line: `${late} are late. Start with those.` };
    return { title: `${today} due today`, line: tomorrow > 0 ? tomorrowLine : "Nothing is late." };
  }

  if (late > 0) return { title: `${late} late`, line: "Nothing else due today." };
  if (tomorrow > 0) return { title: "Nothing due today", line: tomorrowLine };
  return { title: "Nothing due today", line: "Add an order when it comes in." };
}

export interface BoardDay {
  date: string;
  label: string;
  count: number;
  rush: number;
}

/** The next seven days, each with its number of unfinished orders and how many are rush. */
export function weekBoard(orders: OrderModel[], today: string): BoardDay[] {
  return Array.from({ length: 7 }, (_, index) => {
    const date = addDays(today, index);
    const due = orders.filter((order) => order.status === "to_do" && order.due_on === date);

    return {
      date,
      label: index === 0 ? "Today" : dayLabel(date, today).split(" ")[0],
      count: due.length,
      rush: due.filter((order) => order.speed === "rush").length,
    };
  });
}

export interface DaysStrip {
  blocks: number;
  filled: number;
  late: boolean;
  /** More than 10 days: draw one bar instead of blocks. */
  continuous: boolean;
}

/** One block per day from order date to due date, filled as days pass. */
export function daysStrip(orderedOn: string, dueOn: string, today: string): DaysStrip {
  const blocks = Math.max(1, daysBetween(orderedOn, dueOn));
  const late = today > dueOn;
  const passed = Math.min(blocks, Math.max(0, daysBetween(orderedOn, today)));

  return { blocks, filled: late ? blocks : passed, late, continuous: blocks > 10 };
}

/** The short line on an order card. Ready orders never say "late". */
export function dueNote(order: OrderModel, today: string): string {
  if (isLate(order, today)) return daysLeftText(order.due_on, today);
  if (order.due_on === today) return "Due today";
  if (order.due_on === addDays(today, 1)) return "Due tomorrow";
  return order.due_on < today ? `Was due ${longDate(order.due_on)}` : `Due ${longDate(order.due_on)}`;
}

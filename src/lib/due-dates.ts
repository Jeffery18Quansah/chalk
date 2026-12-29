import type { OrderSpeed } from "@/models/order";
import type { Weekday } from "@/models/profile";

// Dates here are always "YYYY-MM-DD" strings, matching the database's `date` columns.
// Doing the maths in UTC means a date never shifts by a day because of the phone's clock.

const weekdayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function toUtcDate(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

/** Today's date where the business is, e.g. "2026-12-29". */
export function todayIn(timezone: string, now: Date = new Date()): string {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function addDays(date: string, days: number): string {
  const next = toUtcDate(date);
  next.setUTCDate(next.getUTCDate() + days);
  return next.toISOString().slice(0, 10);
}

export function weekdayOf(date: string): Weekday {
  return toUtcDate(date).getUTCDay() as Weekday;
}

function isWorkingDay(date: string, workingDays: Weekday[]): boolean {
  return workingDays.length === 0 || workingDays.includes(weekdayOf(date));
}

/** The next `count` working days, starting with `from` itself if it is one. */
function workingDaysFrom(from: string, count: number, workingDays: Weekday[]): string[] {
  const days: string[] = [];
  let date = from;
  while (days.length < count) {
    if (isWorkingDay(date, workingDays)) days.push(date);
    date = addDays(date, 1);
  }
  return days;
}

/** Order date + usual days, counting only working days. */
export function standardDueDate(orderedOn: string, usualDays: number, workingDays: Weekday[]): string {
  let date = orderedOn;
  let counted = 0;
  while (counted < usualDays) {
    date = addDays(date, 1);
    if (isWorkingDay(date, workingDays)) counted += 1;
  }
  return date;
}

interface ReadyByChoicesInput {
  speed: OrderSpeed;
  today: string;
  usualDays: number;
  workingDays: Weekday[];
}

/** The three quick dates under "Ready by". Standard starts at the standard date; rush starts today. */
export function readyByChoices({ speed, today, usualDays, workingDays }: ReadyByChoicesInput): string[] {
  const first = speed === "standard" ? standardDueDate(today, usualDays, workingDays) : today;
  return workingDaysFrom(first, 3, workingDays);
}

/** "Today", or a short day and date like "Wed 30". */
export function dayLabel(date: string, today: string): string {
  if (date === today) return "Today";
  const utc = toUtcDate(date);
  return `${weekdayNames[utc.getUTCDay()]} ${utc.getUTCDate()}`;
}
